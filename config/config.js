const PORT = process.env.PORT;
const MONGO_URI = process.env.MONGO_URI;
const CLOUDINARY_NAME = process.env.CLOUDINARY_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET;
const ADMIN_NAME = process.env.ADMIN_NAME;
const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY || process.env.OTP_API_KEY;
const FAST2SMS_OTP_ID = process.env.FAST2SMS_OTP_ID || process.env.OTP_ID;
const FAST2SMS_WA_PHONE_NUMBER_ID = process.env.FAST2SMS_WA_PHONE_NUMBER_ID;
const FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID =
  process.env.FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID;
const ORDER_ALERT_WHATSAPP_NUMBERS = process.env.ORDER_ALERT_WHATSAPP_NUMBERS;
const FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID =
  process.env.FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID;
const FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID =
  process.env.FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID;
const OTP_CAMPAIGN = process.env.OTP_CAMPAIGN;
const OTP_PE_ID = process.env.OTP_PE_ID;
const OTP_ROUTE = process.env.OTP_ROUTE;
const OTP_SENDER_ID = process.env.OTP_SENDER_ID;
const OTP_TEMPLATE_ID = process.env.OTP_TEMPLATE_ID;
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
const ANDROID_APP_SIGNATURE = process.env.ANDROID_APP_SIGNATURE;
const GOOGLE_WEB_CLIENT_ID = process.env.GOOGLE_WEB_CLIENT_ID;
const GOOGLE_ANDROID_CLIENT_ID = process.env.GOOGLE_ANDROID_CLIENT_ID;
const GOOGLE_CLIENT_IDS = process.env.GOOGLE_CLIENT_IDS;
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
const FIREBASE_CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL;
const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY;
const FIREBASE_SERVICE_ACCOUNT_JSON = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const BREVO_SENDER_EMAIL =
  process.env.BREVO_SENDER_EMAIL || "noharcosmetics@gmail.com";
const BREVO_SENDER_NAME = process.env.BREVO_SENDER_NAME || "Nohar Cosmetics";
const ORDER_OWNER_EMAIL = process.env.ORDER_OWNER_EMAIL || "noharcosmetics@gmail.com";
const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
const APP_LATEST_VERSION_CODE = parsePositiveInt(
  process.env.APP_LATEST_VERSION_CODE,
  20,
);
const MIN_OTP_APP_BUILD_CODE = parsePositiveInt(
  process.env.MIN_OTP_APP_BUILD_CODE,
  APP_LATEST_VERSION_CODE,
);
const APP_LATEST_VERSION_NAME =
  process.env.APP_LATEST_VERSION_NAME || "1.1.17";
const APP_FORCE_UPDATE = process.env.APP_FORCE_UPDATE || "true";
const APP_PLAY_STORE_URL =
  process.env.APP_PLAY_STORE_URL ||
  "https://play.google.com/store/apps/details?id=com.nohar";
const RECAPTCHA_PROJECT_ID = process.env.RECAPTCHA_PROJECT_ID;
const RECAPTCHA_API_KEY = process.env.RECAPTCHA_API_KEY;
const RECAPTCHA_ANDROID_SITE_KEY = process.env.RECAPTCHA_ANDROID_SITE_KEY;
const RECAPTCHA_WEB_SITE_KEY = process.env.RECAPTCHA_WEB_SITE_KEY;
const RECAPTCHA_MIN_SCORE = Number.parseFloat(process.env.RECAPTCHA_MIN_SCORE) || 0.5;
// Keep "false" until most users run an app/website version that sends tokens.
const RECAPTCHA_REQUIRED = process.env.RECAPTCHA_REQUIRED === "true";
// When Google cannot be reached, OTP sends are refused. Set "true" only as a
// short emergency switch during a Google outage.
const RECAPTCHA_FAIL_OPEN = process.env.RECAPTCHA_FAIL_OPEN === "true";
// Optional. When set, tokens minted for any other app or website are refused.
const RECAPTCHA_ANDROID_PACKAGE_NAME =
  String(process.env.RECAPTCHA_ANDROID_PACKAGE_NAME || "").trim() || null;
const RECAPTCHA_WEB_HOSTNAMES = String(process.env.RECAPTCHA_WEB_HOSTNAMES || "")
  .split(",")
  .map((host) => host.trim().toLowerCase())
  .filter(Boolean);

// Cloudflare adds this secret as a request header (Transform Rule). A request
// carrying it came through Cloudflare, so its CF-Connecting-IP can be trusted.
const CLOUDFLARE_ORIGIN_SECRET =
  String(process.env.CLOUDFLARE_ORIGIN_SECRET || "").trim() || null;
// "true" refuses every API request that did not come through Cloudflare.
// Leave it off until the app and website use the Cloudflare domain.
const CLOUDFLARE_ORIGIN_ENFORCE = process.env.CLOUDFLARE_ORIGIN_ENFORCE === "true";

module.exports = {
  PORT,
  MONGO_URI,
  CLOUDINARY_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ADMIN_JWT_SECRET,
  ADMIN_NAME,
  FAST2SMS_API_KEY,
  FAST2SMS_OTP_ID,
  FAST2SMS_WA_PHONE_NUMBER_ID,
  FAST2SMS_WA_ORDER_ALERT_MESSAGE_ID,
  ORDER_ALERT_WHATSAPP_NUMBERS,
  FAST2SMS_WA_ORDER_CONFIRM_MESSAGE_ID,
  FAST2SMS_WA_ORDER_DELIVERED_MESSAGE_ID,
  OTP_CAMPAIGN,
  OTP_PE_ID,
  OTP_ROUTE,
  OTP_SENDER_ID,
  OTP_TEMPLATE_ID,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  ANDROID_APP_SIGNATURE,
  GOOGLE_WEB_CLIENT_ID,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_CLIENT_IDS,
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_SERVICE_ACCOUNT_JSON,
  BREVO_API_KEY,
  BREVO_SENDER_EMAIL,
  BREVO_SENDER_NAME,
  ORDER_OWNER_EMAIL,
  APP_LATEST_VERSION_CODE,
  MIN_OTP_APP_BUILD_CODE,
  APP_LATEST_VERSION_NAME,
  APP_FORCE_UPDATE,
  APP_PLAY_STORE_URL,
  RECAPTCHA_PROJECT_ID,
  RECAPTCHA_API_KEY,
  RECAPTCHA_ANDROID_SITE_KEY,
  RECAPTCHA_WEB_SITE_KEY,
  RECAPTCHA_MIN_SCORE,
  RECAPTCHA_REQUIRED,
  RECAPTCHA_FAIL_OPEN,
  RECAPTCHA_ANDROID_PACKAGE_NAME,
  RECAPTCHA_WEB_HOSTNAMES,
  CLOUDFLARE_ORIGIN_SECRET,
  CLOUDFLARE_ORIGIN_ENFORCE,
};
