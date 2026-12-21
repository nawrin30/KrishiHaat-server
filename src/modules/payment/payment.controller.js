const Order = require('../order/order.model');
const Batch = require('../batch/batch.model');
const Payment = require('./payment.model');
const { validatePayment } = require('./payment.service');

exports.success = async (req, res) => {
  const client = process.env.CLIENT_URL || 'http://localhost:3000';
  const { tran_id: tranId, val_id: valId } = req.body;
  const order = await Order.findOne({ tranId });
  if (!order) return res.redirect(`${client}/payment/fail?reason=order-not-found`);
  if (order.paymentStatus === 'paid') return res.redirect(`${client}/payment/success?order=${order._id}`);
  if (order.paymentStatus === 'refund_pending') return res.redirect(`${client}/payment/success?status=sold-out-refund-pending`);
  const validation = valId ? await validatePayment(valId) : {};
  const valid = validation.status === 'VALID' && Number(validation.amount) === Number(order.totalAmount) && validation.tran_id === order.tranId;
  if (!valid) {
    await Order.updateOne({ _id: order._id, status: 'pending', paymentProcessing: { $ne: true } }, { $set: { status: 'failed' } });
    if (!await Payment.exists({ tranId, status: 'FAILED' })) await Payment.create({ orderId: order._id, batchId: order.batchId, tranId, amount: order.totalAmount, status: 'FAILED', buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName });
    return res.redirect(`${client}/payment/fail`);
  }
  // Claim the callback once so repeated success notifications cannot decrement stock twice.
  const claimed = await Order.findOneAndUpdate({ _id: order._id, status: 'pending', paymentProcessing: { $ne: true } }, { $set: { paymentProcessing: true } }, { new: true });
  if (!claimed) return res.redirect(`${client}/payment/success?status=processing`);
  const updated = await Batch.findOneAndUpdate(
    { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
    { $inc: { availableKg: -order.quantityKg } }, { new: true }
  );
  if (!await Payment.exists({ tranId, status: 'VALID' })) await Payment.create({
    orderId: order._id, batchId: order.batchId, tranId, valId, amount: order.totalAmount,
    status: 'VALID', cardType: validation.card_type, buyerEmail: order.buyerEmail,
    operatorEmail: order.operatorEmail, cropName: order.cropName
  });
  if (!updated) {
    await Order.updateOne({ _id: order._id }, { $set: { status: 'cancelled', paymentStatus: 'unpaid', paymentProcessing: false } });
    return res.redirect(`${client}/payment/success?status=sold-out-refund-pending`);
  }
  await Order.updateOne({ _id: order._id }, { $set: { status: 'confirmed', paymentStatus: 'paid', paymentProcessing: false } });
  res.redirect(`${client}/payment/success?order=${order._id}`);
};
exports.fail = async (req, res) => {
  const order = await Order.findOne({ tranId: req.body.tran_id });
  if (order && order.status === 'pending' && !await Payment.exists({ tranId: order.tranId, status: 'FAILED' })) { order.status = 'failed'; await order.save(); await Payment.create({ orderId: order._id, batchId: order.batchId, tranId: order.tranId, amount: order.totalAmount, status: 'FAILED', buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName }); }
  res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/payment/fail`);
};
exports.cancel = async (req, res) => {
  const order = await Order.findOne({ tranId: req.body.tran_id });
  if (order && order.status === 'pending' && !await Payment.exists({ tranId: order.tranId, status: 'CANCELLED' })) { order.status = 'failed'; await order.save(); await Payment.create({ orderId: order._id, batchId: order.batchId, tranId: order.tranId, amount: order.totalAmount, status: 'CANCELLED', buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName }); }
  res.redirect(`${process.env.CLIENT_URL || 'http://localhost:3000'}/payment/cancel`);
};
exports.mine = async (req, res) => res.json(await Payment.find({ buyerEmail: req.user.email }).sort({ createdAt: -1 }));
exports.all = async (_req, res) => res.json(await Payment.find().sort({ createdAt: -1 }));


// Local demo checkout: this is simulated and never charges real money.
exports.demoOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, buyerEmail: req.user.email });
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  const payment = await Payment.findOne({ orderId: order._id, status: 'DEMO_VALID' });
  res.json({
    orderId: order._id,
    tranId: order.tranId,
    cropName: order.cropName,
    quantityKg: order.quantityKg,
    totalAmount: order.totalAmount,
    paymentStatus: order.paymentStatus,
    orderStatus: order.status,
    alreadyPaid: order.paymentStatus === 'paid',
    paymentMethod: payment?.cardType || null
  });
};

exports.demoResult = async (req, res) => {
  const { result, method } = req.body || {};
  const allowedResults = ['success', 'fail', 'cancel'];
  const allowedMethods = ['bKash', 'Nagad', 'Rocket', 'Visa', 'Mastercard'];
  if (!allowedResults.includes(result)) {
    return res.status(400).json({ message: 'Choose a valid demo payment result.' });
  }
  if (result === 'success' && !allowedMethods.includes(method)) {
    return res.status(400).json({ message: 'Choose a valid payment method.' });
  }

  const order = await Order.findOne({ _id: req.params.orderId, buyerEmail: req.user.email });
  if (!order) return res.status(404).json({ message: 'Order not found.' });

  if (order.paymentStatus === 'paid') {
    const existing = await Payment.findOne({ orderId: order._id, status: 'DEMO_VALID' });
    return res.json({ ok: true, paid: true, tranId: order.tranId, payment: existing, message: 'This order is already paid.' });
  }
  if (order.status !== 'pending' || order.paymentProcessing) {
    return res.status(409).json({ message: 'This order is no longer awaiting payment.' });
  }

  if (result !== 'success') {
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending', paymentStatus: 'unpaid', paymentProcessing: false },
      { $set: { paymentProcessing: true } },
      { new: true }
    );
    if (!claimed) return res.status(409).json({ message: 'Payment is already being processed.' });
    const status = result === 'cancel' ? 'CANCELLED' : 'FAILED';
    await Payment.updateOne(
      { orderId: order._id, status: { $in: ['FAILED', 'CANCELLED'] } },
      { $setOnInsert: { orderId: order._id, batchId: order.batchId, tranId: order.tranId, amount: order.totalAmount, status, buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName, cardType: method || 'Demo' } },
      { upsert: true }
    );
    await Order.updateOne({ _id: order._id, paymentProcessing: true }, {
      $set: { status: result === 'cancel' ? 'cancelled' : 'failed', paymentProcessing: false }
    });
    return res.json({ ok: true, paid: false, tranId: order.tranId, status, message: result === 'cancel' ? 'Payment cancelled.' : 'Demo payment failed.' });
  }

  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: 'pending', paymentStatus: 'unpaid', paymentProcessing: false },
    { $set: { paymentProcessing: true } },
    { new: true }
  );
  if (!claimed) return res.status(409).json({ message: 'Payment is already being processed.' });

  const stock = await Batch.findOneAndUpdate(
    { _id: order.batchId, status: 'open', availableKg: { $gte: order.quantityKg } },
    { $inc: { availableKg: -order.quantityKg } },
    { new: true }
  );

  if (!stock) {
    await Order.updateOne({ _id: order._id, paymentProcessing: true }, {
      $set: { status: 'cancelled', paymentStatus: 'unpaid', paymentProcessing: false }
    });
    return res.status(409).json({ ok: false, paid: false, refundPending: true, message: 'Stock is no longer available. No demo payment was recorded as successful.' });
  }

  try {
    await Payment.create({
      orderId: order._id, batchId: order.batchId, tranId: order.tranId,
      amount: order.totalAmount, currency: 'BDT', status: 'DEMO_VALID',
      cardType: method, buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail, cropName: order.cropName
    });
    await Order.updateOne({ _id: order._id, paymentProcessing: true }, {
      $set: { status: 'confirmed', paymentStatus: 'paid', paymentProcessing: false }
    });
  } catch (error) {
    await Batch.updateOne({ _id: stock._id }, { $inc: { availableKg: order.quantityKg } });
    await Order.updateOne({ _id: order._id, paymentProcessing: true }, { $set: { paymentProcessing: false } });
    throw error;
  }

  return res.json({
    ok: true, paid: true, tranId: order.tranId, method,
    amount: order.totalAmount, message: 'Demo payment successful.'
  });
};
