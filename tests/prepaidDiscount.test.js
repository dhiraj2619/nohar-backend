const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getPrepaidDiscount,
  normalizePrepaidDiscountType,
  normalizePrepaidDiscountValue,
} = require("../utils/prepaidDiscount");

test("no discount when type is NONE or missing", () => {
  assert.equal(getPrepaidDiscount(1000, {}), 0);
  assert.equal(
    getPrepaidDiscount(1000, { prepaidDiscountType: "NONE", prepaidDiscountValue: 50 }),
    0,
  );
});

test("flat discount in rupees", () => {
  assert.equal(
    getPrepaidDiscount(1000, { prepaidDiscountType: "FLAT", prepaidDiscountValue: 50 }),
    50,
  );
});

test("percent discount is rounded to whole rupees", () => {
  assert.equal(
    getPrepaidDiscount(599, { prepaidDiscountType: "PERCENT", prepaidDiscountValue: 5 }),
    30,
  );
});

test("discount never takes the total below Rs 1", () => {
  assert.equal(
    getPrepaidDiscount(100, { prepaidDiscountType: "FLAT", prepaidDiscountValue: 500 }),
    99,
  );
  assert.equal(
    getPrepaidDiscount(100, { prepaidDiscountType: "PERCENT", prepaidDiscountValue: 150 }),
    99,
  );
});

test("normalizers reject bad input", () => {
  assert.equal(normalizePrepaidDiscountType("flat"), "FLAT");
  assert.equal(normalizePrepaidDiscountType("weird"), "NONE");
  assert.equal(normalizePrepaidDiscountValue("-5"), 0);
  assert.equal(normalizePrepaidDiscountValue("abc"), 0);
});
