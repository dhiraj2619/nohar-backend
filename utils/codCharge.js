// Cash on Delivery charges, set by the admin in Settings:
// NONE, FLAT (a fixed Rs. amount) or PERCENT (a % of the order total).
// The website and app use the same rule, so keep them in step.

const COD_CHARGE_TYPES = ["NONE", "FLAT", "PERCENT"];

const normalizeCodChargeType = (value, fallback = "NONE") => {
  const normalizedValue = String(value || "")
    .trim()
    .toUpperCase();

  return COD_CHARGE_TYPES.includes(normalizedValue) ? normalizedValue : fallback;
};

const normalizeCodChargeValue = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Number(amount.toFixed(2)) : 0;
};

// Returns the COD charge in Rs. for an order total, rounded to whole rupees.
const getCodCharge = (baseTotal, settings = {}) => {
  const type = normalizeCodChargeType(settings?.codChargeType);
  const value = normalizeCodChargeValue(settings?.codChargeValue);
  const total = Math.max(0, Number(baseTotal) || 0);

  if (type === "FLAT") return Math.round(value);
  if (type === "PERCENT") return Math.round((total * Math.min(value, 100)) / 100);
  return 0;
};

module.exports = {
  normalizeCodChargeType,
  normalizeCodChargeValue,
  getCodCharge,
};
