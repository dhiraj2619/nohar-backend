// WhatsApp "Order confirmed" and "Order delivered" messages sent to the customer
// through the Fast2SMS WhatsApp API (https://www.fast2sms.com/dev/whatsapp), on the
// phone number they verified with OTP at login (User.phone), plus a "New order
// received" alert to the store owner.
//
// Required env vars (a message is skipped silently until they are set):
//   FAST2SMS_API_KEY                       – same key already used for OTP
//   FAST2SMS_WA_PHONE_NUMBER_ID            – "Phone Number ID" from Fast2SMS → WhatsApp
//   FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID   – "Message ID" of the approved confirmed template
//   FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID – "Message ID" of the approved delivered template
//   FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID     – "Message ID" of the approved owner template
//   ORDER_ALERT_WHATSAPP_NUMBERS           – owner number(s), comma separated, e.g. 9876543210,9123456789
//
// Owner template must have exactly 7 variables, in this order:
//   {{1}} order number   {{2}} customer name   {{3}} customer phone
//   {{4}} items          {{5}} total amount    {{6}} payment
//   {{7}} delivery address
//
// Delivered template must have exactly 2 variables, in this order:
//   {{1}} order number without prefix (e.g. 123456)   {{2}} reward points earned
// plus a static "Rate Us Now" URL button (no variable needed).
//
// Confirmed template must have exactly 4 variables, in this order:
//   {{1}} order number   {{2}} total amount (number only, e.g. 2200)
//   {{3}} payment details (e.g. Partial COD / PARTIALLY_PAID / via website)
//   {{4}} items (e.g. 2 x Riyansh Amrit Juice 500ml (₹1100.00/-))
// plus a static "Download App" URL button (no variable needed).
const axios = require("axios");
const {
  FAST2SMS_API_KEY,
  FAST2SMS_WA_PHONE_NUMBER_ID,
  FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID,
  FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID,
  FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID,
  ORDER_ALERT_WHATSAPP_NUMBERS,
} = require("../config/config");

const FAST2SMS_WHATSAPP_URL = "https://www.fast2sms.com/dev/whatsapp";

const PAYMENT_LABELS = {
  COD: "Cash on Delivery",
  PARTIAL_COD: "Partial COD",
  FULL: "Paid online",
};

// Fast2SMS expects 10-digit Indian mobile numbers.
const toIndianMobile = (value) => {
  const digits = String(value ?? "").replace(/\D/g, "").slice(-10);
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
};

const getOwnerNumbers = () =>
  String(ORDER_ALERT_WHATSAPP_NUMBERS || "")
    .split(",")
    .map(toIndianMobile)
    .filter(Boolean);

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

const getPaymentText = (order) =>
  [
    PAYMENT_LABELS[order?.paymentMode] || order?.paymentMode,
    order?.paymentStatus,
    order?.bookingSource ? `via ${order.bookingSource}` : "",
  ]
    .filter(Boolean)
    .join(" / ");

// "2200" or "2199.50" – the template itself adds the ₹ sign and "/-".
const formatAmount = (amount) => {
  const value = Number(amount || 0);
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
};

// "2 x Riyansh Amrit Juice 500ml (₹1100.00/-), 1 x ..." – WhatsApp variables
// cannot contain new lines, so multiple items are joined with commas.
const getCustomerItemsText = (order) =>
  (order?.orderItems || [])
    .map(
      (item) =>
        `${Number(item?.quantity || 0)} x ${item?.name || "Product"} (₹${Number(
          item?.price || 0,
        ).toFixed(2)}/-)`,
    )
    .join(", ");

const buildCustomerVariables = ({ order, orderNumber }) =>
  [
    orderNumber,
    formatAmount(order?.totalPrice),
    getPaymentText(order),
    getCustomerItemsText(order),
  ].map((value) => cleanVariable(value, 900));

const formatRupees = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const buildOwnerVariables = ({ order, orderNumber, customer }) => {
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

  return [
    orderNumber,
    customer?.fullName || shipping.name || "Customer",
    customer?.phone || shipping.mobile || "N/A",
    items,
    formatRupees(order?.totalPrice),
    getPaymentText(order),
    address,
  ].map((value) => cleanVariable(value));
};

const sendWhatsAppTemplate = async ({ label, messageId, numbers, variables }) => {
  if (
    !FAST2SMS_API_KEY ||
    !FAST2SMS_WA_PHONE_NUMBER_ID ||
    !messageId ||
    !numbers.length
  ) {
    return { skipped: true };
  }

  try {
    const { data } = await axios.get(FAST2SMS_WHATSAPP_URL, {
      headers: { authorization: FAST2SMS_API_KEY },
      params: {
        message_id: messageId,
        phone_number_id: FAST2SMS_WA_PHONE_NUMBER_ID,
        numbers: numbers.join(","),
        variables_values: variables.join("|"),
      },
      timeout: 15000,
    });

    if (data?.return === false) {
      console.error(`${label} rejected:`, data?.message || data);
    }

    return data;
  } catch (error) {
    console.error(`${label} failed:`, {
      message: error?.message,
      status: error?.response?.status,
      response: error?.response?.data,
    });
    return null;
  }
};

const sendNewOrderAlertToOwner = ({ order, orderNumber, customer }) =>
  sendWhatsAppTemplate({
    label: "Owner order WhatsApp",
    messageId: FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID,
    numbers: getOwnerNumbers(),
    variables: buildOwnerVariables({ order, orderNumber, customer }),
  });

const sendOrderConfirmationToCustomer = ({ order, orderNumber, customer }) => {
  const customerNumber = toIndianMobile(customer?.phone);

  return sendWhatsAppTemplate({
    label: "Customer order WhatsApp",
    messageId: FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID,
    numbers: customerNumber ? [customerNumber] : [],
    variables: buildCustomerVariables({ order, orderNumber }),
  });
};

// "ORDER-#123456" -> "123456" – the template itself adds the "#".
const formatOrderNumber = (orderNumber) =>
  String(orderNumber ?? "").replace(/^order[\s_-]*/i, "").replace(/^#+/, "");

// The template is about the points earned, so orders without points are skipped.
const sendOrderDeliveredToCustomer = async ({ orderNumber, customer, points }) => {
  const customerNumber = toIndianMobile(customer?.phone);

  if (!(points > 0)) return { skipped: true };

  return sendWhatsAppTemplate({
    label: "Order delivered WhatsApp",
    messageId: FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID,
    numbers: customerNumber ? [customerNumber] : [],
    variables: [formatOrderNumber(orderNumber), formatAmount(points)].map((value) =>
      cleanVariable(value),
    ),
  });
};

module.exports = {
  sendNewOrderAlertToOwner,
  sendOrderConfirmationToCustomer,
  sendOrderDeliveredToCustomer,
};
