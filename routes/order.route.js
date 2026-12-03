const express = require("express");
const {
  createOrder,
  cancelOrder,
  getOrders,
  getUserOrders,
  downloadOrderInvoice,
  updateOrderStatus,
} = require("../controllers/order.controller");
const { isAdminAuth, isAuth } = require("../middlewares/auth.middleware");

const orderRouter = express.Router();

orderRouter.post("/create", createOrder);
orderRouter.get("/", isAdminAuth, getOrders);
orderRouter.get("/user/:userId", getUserOrders);
orderRouter.get("/:orderId/invoice", isAuth, downloadOrderInvoice);
// Admin only: these change reward points. Customers cancel through WhatsApp support.
orderRouter.put("/cancel/:orderId", isAdminAuth, cancelOrder);
orderRouter.put("/status/:orderId", isAdminAuth, updateOrderStatus);

module.exports = orderRouter;
