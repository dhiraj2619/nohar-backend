const WalletTransaction = require("../models/walletTransaction.model");
const AdminInfo = require("../models/adminInfo.model");
const User = require("../models/users.model");

const SIGNUP_BONUS_VALID_DAYS = 30;
const ORDER_REWARD_MATURITY_MINUTES = 10;
const DEFAULT_SIGNUP_BONUS_AMOUNT = 50;
const REWARD_TRANSACTION_TYPES = [
  "SIGNUP_BONUS",
  "ORDER_REWARD",
  "REDEEM",
  "EXPIRE",
  "ADJUSTMENT",
];

const normalizePointValue = (value) => {
  const numericValue = Number(value || 0);

  return Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0;
};

const getPointBalance = (user) =>
  normalizePointValue(
    user?.rewardPoints !== undefined && user?.rewardPoints !== null
      ? user.rewardPoints
      : user?.walletBalance,
  );

const syncPointBalance = (user, nextPoints) => {
  const pointValue = normalizePointValue(nextPoints);

  user.rewardPoints = pointValue;
  user.walletBalance = pointValue;

  return pointValue;
};

const addDays = (days) => {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

const addMinutes = (minutes) => {
  return new Date(Date.now() + minutes * 60 * 1000);
};

const getRewardSettings = async () => {
  const settings = await AdminInfo.findOne()
    .select("newCustomerWelcomeBonus")
    .lean();

  return {
    welcomeBonusAmount: Number(settings?.newCustomerWelcomeBonus ?? DEFAULT_SIGNUP_BONUS_AMOUNT),
  };
};

const creditSignupBonus = async (userId) => {
  const user = await User.findById(userId);

  if (!user || user.signupBonusGranted) return null;
  const { welcomeBonusAmount } = await getRewardSettings();
  const bonusAmount = Math.max(0, Number(welcomeBonusAmount || 0));

  if (bonusAmount <= 0) return null;

  const expiresAt = addDays(SIGNUP_BONUS_VALID_DAYS);

  const tx = await WalletTransaction.create({
    user: user._id,
    type: "SIGNUP_BONUS",
    amount: bonusAmount,
    points: bonusAmount,
    note: "Welcome Reward Points",
    expiresAt,
    status: "ACTIVE",
  });

  syncPointBalance(user, getPointBalance(user) + bonusAmount);
  user.signupBonusGranted = true;
  await user.save();

  return tx;
};

// An order's reward that is currently in the customer's balance. Orders placed before
// points moved to delivery already have one, so they are never credited twice.
const findActiveOrderReward = (orderId, session) =>
  WalletTransaction.findOne({
    type: "ORDER_REWARD",
    sourceOrder: orderId,
    reversedAt: null,
  }).session(session);

// Credits the order's reward points. Call inside the transaction that marks the order
// DELIVERED. Returns the points the customer has earned on this order.
const creditOrderReward = async ({ order, session }) => {
  const existingReward = await findActiveOrderReward(order._id, session);

  if (existingReward) return normalizePointValue(existingReward.points);

  const points = normalizePointValue(order.rewardPointsEarned);

  if (points <= 0) return 0;

  const user = await User.findById(order.user).session(session);

  if (!user) return 0;

  await WalletTransaction.create(
    [
      {
        user: user._id,
        type: "ORDER_REWARD",
        amount: 0,
        points,
        sourceOrder: order._id,
        note: "Reward points for delivered order",
        expiresAt: null,
        status: "SETTLED",
      },
    ],
    { session },
  );

  syncPointBalance(user, getPointBalance(user) + points);
  await user.save({ session });

  return points;
};

// Takes back points earned on an order. Call inside the transaction that cancels it.
// If some were already spent, the balance stops at 0 instead of going negative.
const reverseOrderReward = async ({ order, session }) => {
  const reward = await findActiveOrderReward(order._id, session);

  if (!reward) return 0;

  reward.reversedAt = new Date();
  await reward.save({ session });

  const user = await User.findById(reward.user).session(session);

  if (!user) return 0;

  const balance = getPointBalance(user);
  const points = Math.min(balance, normalizePointValue(reward.points));

  if (points <= 0) return 0;

  await WalletTransaction.create(
    [
      {
        user: user._id,
        type: "ADJUSTMENT",
        amount: 0,
        points: -points,
        sourceOrder: order._id,
        note: "Reward points deducted for cancelled order",
        status: "SETTLED",
      },
    ],
    { session },
  );

  syncPointBalance(user, balance - points);
  await user.save({ session });

  return points;
};

const redeemPoints = async ({ userId, points }) => {
  const user = await User.findById(userId);

  if (!user) return null;

  const redeemPointsValue = Number(points || 0);

  if (redeemPointsValue <= 0) {
    throw new Error("points must be greater than 0");
  }

  if (Number(user.rewardPoints || 0) < redeemPointsValue) {
    throw new Error("Insufficient reward points");
  }

  syncPointBalance(user, getPointBalance(user) - redeemPointsValue);

  const tx = await WalletTransaction.create({
    user: user._id,
    type: "REDEEM",
    points: redeemPointsValue,
    amount: redeemPointsValue,
    note: "Redeemed reward points",
    status: "REDEEMED",
  });
  await user.save();
  return tx;
};

const expireSignupBonuses = async () => {
  const now = new Date();

  const expiredTransactions = await WalletTransaction.find({
    type: "SIGNUP_BONUS",
    status: "ACTIVE",
    expiresAt: { $lte: now },
  });

  for (const tx of expiredTransactions) {
    tx.status = "EXPIRED";
    await tx.save();

    await User.findByIdAndUpdate(tx.user, {
      $inc: {
        rewardPoints: -tx.amount,
        walletBalance: -tx.amount,
      },
    });
  }

  return expiredTransactions.length;
};

const settleMaturedOrderRewards = async () => {
  const now = new Date();

  const maturedTransactions = await WalletTransaction.find({
    type: "ORDER_REWARD",
    status: "ACTIVE",
    expiresAt: { $lte: now },
    points: { $gt: 0 },
  });

  for (const tx of maturedTransactions) {
    const points = Number(tx.points || 0);

    if (points <= 0) {
      continue;
    }

    const user = await User.findById(tx.user);

    if (!user) {
      tx.status = "EXPIRED";
      tx.note = "Order reward could not be settled because user was missing";
      await tx.save();
      continue;
    }

    tx.status = "SETTLED";
    tx.note = "Order reward settled";
    await user.save();

    await tx.save();
  }

  return maturedTransactions.length;
};


module.exports = {
  creditSignupBonus,
  creditOrderReward,
  reverseOrderReward,
  getPointBalance,
  redeemPoints,
  expireSignupBonuses,
  syncPointBalance,
  settleMaturedOrderRewards,
};
