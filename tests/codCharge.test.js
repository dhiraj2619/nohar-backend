// COD charges set in admin Settings. Run: node --test tests/codCharge.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { getCodCharge, normalizeCodChargePercent } = require("../utils/codCharge");

const settings = (codChargePercent, codChargeMinimum) => ({
  codChargePercent,
  codChargeMinimum,
});

test("the minimum applies when the % charge is lower", () => {
  // 2% of 2500 = 50, below the Rs. 60 minimum
  assert.equal(getCodCharge(2500, settings(2, 60)), 60);
});

test("the % charge applies when it is higher than the minimum", () => {
  // 2% of 5000 = 100
  assert.equal(getCodCharge(5000, settings(2, 60)), 100);
  assert.equal(getCodCharge(3049, settings(2, 60)), 61); // 60.98 rounds to 61
});

test("only a % or only a minimum also works", () => {
  assert.equal(getCodCharge(800, settings(2, 0)), 16);
  assert.equal(getCodCharge(800, settings(0, 49)), 49);
});

test("no charge when nothing is set, values are invalid, or the total is 0", () => {
  assert.equal(getCodCharge(800, {}), 0);
  assert.equal(getCodCharge(800, settings("abc", -5)), 0);
  assert.equal(getCodCharge(0, settings(2, 60)), 0);
});

test("the percentage is capped at 100", () => {
  assert.equal(normalizeCodChargePercent(150), 100);
  assert.equal(getCodCharge(800, settings(150, 0)), 800);
});
