const axios = require('axios');
const BASE = process.env.SSLCOMMERZ_IS_LIVE === 'true'
  ? 'https://securepay.sslcommerz.com'
  : 'https://sandbox.sslcommerz.com';

exports.startPayment = async (order) => {
  if (!process.env.SSLCOMMERZ_STORE_ID || !process.env.SSLCOMMERZ_STORE_PASSWORD) {
    return { GatewayPageURL: null, demo: true };
  }
  const server = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
  const payload = {
    store_id: process.env.SSLCOMMERZ_STORE_ID,
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD,
    total_amount: order.totalAmount, currency: 'BDT', tran_id: order.tranId,
    success_url: `${server}/api/payments/success`,
    fail_url: `${server}/api/payments/fail`,
    cancel_url: `${server}/api/payments/cancel`,
    cus_name: order.buyerName || 'KrishiHaat Buyer',
    cus_email: order.buyerEmail, cus_add1: order.deliveryAddress || 'Bangladesh',
    cus_city: order.deliveryDistrict || 'Dhaka', cus_country: 'Bangladesh',
    cus_phone: order.buyerPhone || '01700000000',
    shipping_method: 'NO', product_name: order.cropName, product_category: 'Agriculture',
    product_profile: 'non-physical-goods'
  };
  const response = await axios.post(`${BASE}/gwprocess/v4/api.php`, new URLSearchParams(payload));
  return response.data;
};

exports.validatePayment = async (valId) => {
  const response = await axios.get(`${BASE}/validator/api/validationserverAPI.php`, {
    params: { val_id: valId, store_id: process.env.SSLCOMMERZ_STORE_ID, store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD, format: 'json' }
  });
  return response.data;
};
