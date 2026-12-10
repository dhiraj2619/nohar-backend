// COD charges set in admin Settings. Run: node --test tests/codCharge.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { getCodCharge, normalizeCodChargeType } = require("../utils/codCharge");

const settings = (codChargeType, codChargeValue) => ({
  codChargeType,
  codChargeValue,
});

test("a fixed COD charge is added as set", () => {
  assert.equal(getCodCharge(800, settings("FLAT", 49)), 49);
});

test("a percentage COD charge is worked out on the order total", () => {
  assert.equal(getCodCharge(800, settings("PERCENT", 2)), 16);
  assert.equal(getCodCharge(849, settings("PERCENT", 2)), 17); // 16.98 rounds to 17
});

test("a percentage is capped at 100", () => {
  assert.equal(getCodCharge(800, settings("PERCENT", 150)), 800);
});

test("no charge for NONE, zero or invalid values", () => {
  assert.equal(getCodCharge(800, settings("NONE", 49)), 0);
  assert.equal(getCodCharge(800, settings("FLAT", 0)), 0);
  assert.equal(getCodCharge(800, settings("PERCENT", "abc")), 0);
  assert.equal(getCodCharge(800, {}), 0);
});

test("the charge type is read in any case and defaults to NONE", () => {
  assert.equal(normalizeCodChargeType("percent"), "PERCENT");
  assert.equal(normalizeCodChargeType("DISCOUNT"), "NONE");
});
