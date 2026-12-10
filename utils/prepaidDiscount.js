// Discount on fully prepaid (online) orders, set by the admin in Settings:
// NONE, FLAT (a fixed Rs. amount) or PERCENT (a % of the order total).
// Rounded to whole rupees; never takes an order below Rs. 1.
// The website and app use the same rule, so keep them in step.

const PREPAID_DISCOUNT_TYPES = ["NONE", "FLAT", "PERCENT"];

const normalizePrepaidDiscountType = (value, fallback = "NONE") => {
  const normalizedValue = String(value || "")
    .trim()
    .toUpperCase();

  return PREPAID_DISCOUNT_TYPES.includes(normalizedValue)
    ? normalizedValue
    : fallback;
};

const normalizePrepaidDiscountValue = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Number(amount.toFixed(2)) : 0;
};

const getPrepaidDiscount = (baseTotal, settings = {}) => {
  const type = normalizePrepaidDiscountType(settings?.prepaidDiscountType);
  const value = normalizePrepaidDiscountValue(settings?.prepaidDiscountValue);
  const total = Math.max(0, Number(baseTotal) || 0);
  let discount = 0;

  if (type === "FLAT") discount = Math.round(value);
  if (type === "PERCENT") discount = Math.round((total * Math.min(value, 100)) / 100);

  return Math.max(0, Math.min(discount, Math.floor(total - 1)));
};

module.exports = {
  normalizePrepaidDiscountType,
  normalizePrepaidDiscountValue,
  getPrepaidDiscount,
};
