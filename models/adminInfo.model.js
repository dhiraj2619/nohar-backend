const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
  {
    public_id: {
      type: String,
      default: null,
    },
    url: {
      type: String,
      default: null,
    },
  },
  { _id: false },
);

const adminInfoSchema = new mongoose.Schema(
  {
    ownerName: {
      type: String,
      trim: true,
      default: "Nohar Owner",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "noharcosmetics@gmail.com",
    },
    address: {
      type: String,
      trim: true,
      default: "Dwarka Circle, Kathe Lane, Nashik, Maharashtra, India",
    },
    gstNumber: {
      type: String,
      trim: true,
      default: "",
    },
    authorizedSignatory: {
      type: mediaSchema,
      default: null,
    },
    allowCOD: {
      type: Boolean,
      default: true,
    },
    // Charges added to Cash on Delivery orders: NONE, FLAT (codChargeValue
    // is in Rs.) or PERCENT (codChargeValue is a % of the order total).
    codChargeType: {
      type: String,
      enum: ["NONE", "FLAT", "PERCENT"],
      default: "NONE",
    },
    codChargeValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    allowOnline: {
      type: Boolean,
      default: true,
    },
    // Discount on fully prepaid (online) orders: NONE, FLAT (value in Rs.)
    // or PERCENT (value is a % of the order total).
    prepaidDiscountType: {
      type: String,
      enum: ["NONE", "FLAT", "PERCENT"],
      default: "NONE",
    },
    prepaidDiscountValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    allowPartial: {
      type: Boolean,
      default: false,
    },
    partialPaymentType: {
      type: String,
      enum: ["PERCENT", "FLAT"],
      default: "PERCENT",
    },
    partialPaymentValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    freeShippingAbove: {
      type: Number,
      default: 899,
      min: 0,
    },
    ordersAcceptedAbove: {
      type: Number,
      default: 499,
      min: 0,
    },
    shippingCharges: {
      type: Number,
      default: 0,
      min: 0,
    },
    newCustomerWelcomeBonus: {
      type: Number,
      default: 50,
      min: 0,
    },
    orderRewardDefault: {
      type: Number,
      default: 2,
      min: 0,
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

const AdminInfo = mongoose.model("AdminInfo", adminInfoSchema);

module.exports = AdminInfo;
