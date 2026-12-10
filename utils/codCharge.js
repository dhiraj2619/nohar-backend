// Cash on Delivery charges, set by the admin in Settings:
// a % of the order total (codChargePercent), but never less than a minimum
// amount in Rs. (codChargeMinimum). Rounded to whole rupees.
// Example with 2% and a Rs. 60 minimum: Rs. 2500 -> Rs. 60, Rs. 5000 -> Rs. 100.
// The website and app use the same rule, so keep them in step.

const normalizeCodChargeAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Number(amount.toFixed(2)) : 0;
};

const normalizeCodChargePercent = (value) =>
  Math.min(normalizeCodChargeAmount(value), 100);

// Returns the COD charge in Rs. for an order total.
const getCodCharge = (baseTotal, settings = {}) => {
  const percent = normalizeCodChargePercent(settings?.codChargePercent);
  const minimum = normalizeCodChargeAmount(settings?.codChargeMinimum);
  const total = Math.max(0, Number(baseTotal) || 0);

  if (total <= 0) return 0;

  const percentCharge = Math.round((total * percent) / 100);
  return Math.max(percentCharge, Math.round(minimum));
};

module.exports = {
  normalizeCodChargeAmount,
  normalizeCodChargePercent,
  getCodCharge,
};
