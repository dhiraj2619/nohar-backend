// Reward points follow the order status: credited on DELIVERED, taken back on CANCELLED.
// Models, sessions and the Fast2SMS call are faked – nothing touches a database or network.
process.env.FAST2SMS_API_KEY = "test-key";
process.env.FAST2SMS_WA_PHONE_NUMBER_ID = "test-phone-id";
process.env.FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID = "777";

const test = require("node:test");
const assert = require("node:assert/strict");
const axios = require("axios");
const mongoose = require("mongoose");

const sent = [];
axios.get = async (url, options) => {
  sent.push(options.params);
  return { data: { return: true } };
};

const Order = require("../models/order.model");
const User = require("../models/users.model");
const WalletTransaction = require("../models/walletTransaction.model");
const {
  advanceOrderPhase,
  cancelOrder,
  updateOrderStatus,
} = require("../controllers/order.controller");

const ORDER_ID = "507f1f77bcf86cd799439011";
let order;
let user;
let transactions;

// Mimics a Mongoose query: awaitable, with chainable session/select/populate.
const query = (value) => {
  const promise = Promise.resolve(value);
  for (const method of ["session", "select", "populate"]) promise[method] = () => promise;
  return promise;
};
const withSave = (doc) => Object.assign(doc, { save: async () => doc });

mongoose.startSession = async () => ({
  withTransaction: (run) => run(),
  endSession: async () => {},
});
Order.findById = () => query(order);
User.findById = () => query(user);
WalletTransaction.findOne = ({ type, sourceOrder }) =>
  query(
    transactions.find(
      (tx) => tx.type === type && tx.sourceOrder === sourceOrder && !tx.reversedAt,
    ) || null,
  );
WalletTransaction.create = async (docs) => {
  transactions.push(...docs.map((doc) => withSave({ ...doc })));
};

const reset = ({ status = "IN_TRANSIT", earned = 40, balance = 10 } = {}) => {
  sent.length = 0;
  transactions = [];
  user = withSave({
    _id: "user",
    phone: "+91 98765 43210",
    rewardPoints: balance,
    walletBalance: balance,
  });
  order = withSave({
    _id: ORDER_ID,
    user: "user",
    orderNumber: "ORDER-#123456",
    orderStatus: status,
    rewardPointsEarned: earned,
  });
};

const call = async (handler, body = {}) => {
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  await handler({ params: { orderId: ORDER_ID }, body }, res);
  await new Promise((resolve) => setTimeout(resolve, 5));
  return res;
};
const setStatus = (status) =>
  call(updateOrderStatus, { status, cancellationReason: "Customer asked" });

test("points are credited only on delivery, with one WhatsApp message", async () => {
  reset({ status: "ORDER_PLACED" });
  await setStatus("READY_TO_PICK");
  await setStatus("IN_TRANSIT");
  assert.equal(user.rewardPoints, 10);
  assert.equal(sent.length, 0);

  assert.equal((await setStatus("DELIVERED")).statusCode, 200);
  assert.equal(user.rewardPoints, 50);
  assert.equal(user.walletBalance, 50);
  assert.deepEqual(sent, [
    {
      message_id: "777",
      phone_number_id: "test-phone-id",
      numbers: "9876543210",
      variables_values: "123456|40",
    },
  ]);

  await setStatus("DELIVERED");
  await setStatus("IN_TRANSIT");
  await setStatus("DELIVERED");
  assert.equal(user.rewardPoints, 50);
  assert.equal(sent.length, 1);
});

test("moving to the final phase also credits points", async () => {
  reset();
  assert.equal((await call(advanceOrderPhase)).body.message, "Order moved to DELIVERED");
  assert.equal(user.rewardPoints, 50);
  assert.equal(sent.length, 1);
  assert.equal((await call(advanceOrderPhase)).statusCode, 400);
});

test("orders that got points when placed are not credited again", async () => {
  reset({ balance: 50 });
  transactions.push(withSave({ type: "ORDER_REWARD", sourceOrder: ORDER_ID, user: "user", points: 40 }));
  await setStatus("DELIVERED");
  assert.equal(user.rewardPoints, 50);
  assert.equal(transactions.length, 1);
  assert.equal(sent[0].variables_values, "123456|40");
});

test("cancelling takes points back once, and re-delivering credits them again", async () => {
  reset();
  await setStatus("DELIVERED");
  await setStatus("CANCELLED");
  await setStatus("CANCELLED");
  assert.equal(user.rewardPoints, 10);
  assert.deepEqual(transactions.map((tx) => tx.points), [40, -40]);

  await setStatus("DELIVERED");
  assert.equal(user.rewardPoints, 50);
  assert.equal(sent.length, 1);
});

test("cancelling before delivery changes no points; spent points stop at zero", async () => {
  reset();
  assert.equal((await call(cancelOrder)).statusCode, 200);
  assert.equal((await call(cancelOrder)).statusCode, 400);
  assert.equal(user.rewardPoints, 10);

  reset();
  await setStatus("DELIVERED");
  user.rewardPoints = user.walletBalance = 15;
  await setStatus("CANCELLED");
  assert.equal(user.rewardPoints, 0);
  assert.equal(transactions.at(-1).points, -15);
});

test("orders without points are delivered without a message", async () => {
  reset({ earned: 0 });
  assert.equal((await setStatus("DELIVERED")).statusCode, 200);
  assert.equal(transactions.length, 0);
  assert.equal(sent.length, 0);
});

test("the order is not saved as delivered if crediting fails", async () => {
  reset();
  let saved = false;
  order.save = async () => {
    saved = true;
  };
  user.save = async () => {
    throw new Error("db");
  };
  assert.equal((await setStatus("DELIVERED")).statusCode, 500);
  assert.equal(saved, false);
  assert.equal(sent.length, 0);
});

test("missing orders, and cancelling without a reason, are rejected", async () => {
  reset();
  assert.equal((await call(updateOrderStatus, { status: "CANCELLED" })).statusCode, 400);
  assert.equal(order.orderStatus, "IN_TRANSIT");
  order = null;
  assert.equal((await setStatus("DELIVERED")).statusCode, 404);
});

test("order list, status and cancel routes require an admin", () => {
  const { isAdminAuth } = require("../middlewares/auth.middleware");
  const router = require("../routes/order.route");
  for (const path of ["/", "/cancel/:orderId", "/status/:orderId"]) {
    const { route } = router.stack.find((layer) => layer.route?.path === path);
    assert.equal(route.stack[0].handle, isAdminAuth);
  }
});
