// WhatsApp "new order received" alert for the store owner, sent through the
// Fast2SMS WhatsApp API (https://www.fast2sms.com/dev/whatsapp).
//
// Required env vars (the alert is skipped silently until all are set):
//   FAST2SMS_API_KEY                   – same key already used for OTP
//   FAST2SMS_WA_PHONE_NUMBER_ID        – "Phone Number ID" from Fast2SMS → WhatsApp
//   FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID – "Message ID" of the approved order-alert template
//   ORDER_ALERT_WHATSAPP_NUMBERS       – owner number(s), comma separated, e.g. 9876543210,9123456789
//
// The approved template must have exactly 7 variables, in this order:
//   {{1}} order number   {{2}} customer name   {{3}} customer phone
//   {{4}} items          {{5}} total amount    {{6}} payment
//   {{7}} delivery address
const axios = require("axios");
const {
  FAST2SMS_API_KEY,
  FAST2SMS_WA_PHONE_NUMBER_ID,
  FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID,
  ORDER_ALERT_WHATSAPP_NUMBERS,
} = require("../config/config");

const FAST2SMS_WHATSAPP_URL = "https://www.fast2sms.com/dev/whatsapp";

const PAYMENT_LABELS = {
  COD: "Cash on Delivery",
  PARTIAL_COD: "Partial COD",
  FULL: "Paid online",
};

const getConfig = () => ({
  apiKey: FAST2SMS_API_KEY,
  phoneNumberId: FAST2SMS_WA_PHONE_NUMBER_ID,
  messageId: FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID,
  numbers: String(ORDER_ALERT_WHATSAPP_NUMBERS || "")
    .split(",")
    .map((value) => value.replace(/\D/g, "").slice(-10))
    .filter((value) => value.length === 10),
});

// WhatsApp template variables cannot contain new lines, tabs or 4+ spaces,
// and Fast2SMS uses "|" to separate variables – clean every value.
const cleanVariable = (value, maxLength = 400) => {
  const text = String(value ?? "")
    .replace(/[|\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!text) return "-";
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
};

const formatRupees = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const buildVariables = ({ order, orderNumber, customer }) => {
  const shipping = order?.shippingInfo || {};
  const items = (order?.orderItems || [])
    .map((item) => `${item?.name || "Product"} x${Number(item?.quantity || 0)}`)
    .join(", ");
  const address = [
    shipping.flatNo,
    shipping.area,
    shipping.landmark,
    shipping.city,
    shipping.state,
    shipping.pincode,
  ]
    .filter(Boolean)
    .join(", ");
  const payment = [
    PAYMENT_LABELS[order?.paymentMode] || order?.paymentMode,
    order?.paymentStatus,
    order?.bookingSource ? `via ${order.bookingSource}` : "",
  ]
    .filter(Boolean)
    .join(" / ");

  return [
    orderNumber,
    customer?.fullName || shipping.name || "Customer",
    customer?.phone || shipping.mobile || "N/A",
    items,
    formatRupees(order?.totalPrice),
    payment,
    address,
  ].map((value) => cleanVariable(value));
};

const sendNewOrderWhatsAppAlert = async ({ order, orderNumber, customer }) => {
  const { apiKey, phoneNumberId, messageId, numbers } = getConfig();

  if (!apiKey || !phoneNumberId || !messageId || !numbers.length) {
    return { skipped: true };
  }

  try {
    const { data } = await axios.get(FAST2SMS_WHATSAPP_URL, {
      headers: { authorization: apiKey },
      params: {
        message_id: messageId,
        phone_number_id: phoneNumberId,
        numbers: numbers.join(","),
        variables_values: buildVariables({ order, orderNumber, customer }).join("|"),
      },
      timeout: 15000,
    });

    if (data?.return === false) {
      console.error("Order WhatsApp alert rejected:", data?.message || data);
    }

    return data;
  } catch (error) {
    console.error("Order WhatsApp alert failed:", {
      message: error?.message,
      status: error?.response?.status,
      response: error?.response?.data,
    });
    return null;
  }
};

module.exports = { sendNewOrderWhatsAppAlert };
