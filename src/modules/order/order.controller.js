const { nanoid } = require('nanoid');
const Batch = require('../batch/batch.model');
const Order = require('./order.model');
const { startPayment } = require('../payment/payment.service');

exports.create = async (req, res) => {
  const { batchId, quantityKg, buyerPhone, deliveryAddress, deliveryDistrict } = req.body;
  const qty = Number(quantityKg);
  if (!Number.isInteger(qty) || qty <= 0) return res.status(400).json({ message: 'Quantity must be a positive whole number' });
  const batch = await Batch.findOne({ _id: batchId, status: 'open', harvestDate: { $gt: new Date() }, availableKg: { $gt: 0 } });
  if (!batch) return res.status(400).json({ message: 'This batch is not available for pre-order' });
  if (qty < batch.minOrderKg || qty > batch.availableKg) return res.status(400).json({ message: `Order must be between ${batch.minOrderKg} and ${batch.availableKg} kg` });
  const totalAmount = qty * batch.pricePerKg + batch.deliveryCharge;
  const tranId = `KH-${nanoid(14)}`;
  const order = await Order.create({
    batchId: batch._id, batchTitle: batch.title, cropName: batch.cropName,
    image: batch.image, harvestDate: batch.harvestDate, operatorEmail: batch.operatorEmail,
    farmName: batch.farmName, buyerName: req.body.buyerName, buyerEmail: req.user.email,
    buyerPhone, deliveryAddress, deliveryDistrict, quantityKg: qty,
    pricePerKg: batch.pricePerKg, deliveryCharge: batch.deliveryCharge,
    totalAmount, tranId
  });
  try {
    // Demo checkout is the default local experience (same simulated flow as the project demo).
    // Real SSLCommerz can be enabled explicitly with PAYMENT_MODE=sslcommerz.
    if ((process.env.PAYMENT_MODE || 'demo').toLowerCase() !== 'sslcommerz') {
      return res.status(201).json({
        order,
        paymentMode: 'demo',
        checkoutUrl: `/payment/checkout?order=${order._id}`
      });
    }
    const payment = await startPayment(order);
    if (!payment.GatewayPageURL) {
      order.status = 'failed';
      await order.save();
      return res.status(503).json({ message: 'SSLCommerz is selected but Store ID/Password are not configured.' });
    }
    return res.status(201).json({ order, paymentMode: 'sslcommerz', gatewayUrl: payment.GatewayPageURL });
  } catch (e) {
    order.status = 'failed'; await order.save();
    throw e;
  }
};
exports.mine = async (req, res) => res.json(await Order.find({ buyerEmail: req.user.email }).sort({ createdAt: -1 }));

exports.stats = async (req, res) => { const orders = await Order.aggregate([{ $match: { buyerEmail: req.user.email } }, { $group: { _id: null, totalOrders: { $sum: 1 }, activeOrders: { $sum: { $cond: [{ $in: ['$status',['confirmed','dispatched']] },1,0] } }, totalKgPurchased: { $sum: { $cond: [{ $eq: ['$paymentStatus','paid'] },'$quantityKg',0] } }, totalSpent: { $sum: { $cond: [{ $eq: ['$paymentStatus','paid'] },'$totalAmount',0] } } } }]); res.json(orders[0] || { totalOrders:0, activeOrders:0, totalKgPurchased:0, totalSpent:0 }); };
exports.cancel = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      buyerEmail: req.user.email
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        message: 'Only pending orders can be cancelled'
      });
    }

    order.status = 'cancelled';
    order.paymentStatus = 'unpaid';
    order.paymentProcessing = false;

    await order.save();

    return res.json({
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Could not cancel order'
    });
  }
};