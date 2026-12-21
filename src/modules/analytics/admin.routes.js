const router = require('express').Router();
const { verifyToken, verifyAdmin } = require('../../middleware/auth');
const c = require('./admin.controller');
router.get('/stats', verifyToken, verifyAdmin, c.stats);
router.get('/users', verifyToken, verifyAdmin, c.users);
router.get('/batches', verifyToken, verifyAdmin, c.batches);
router.get('/payments', verifyToken, verifyAdmin, c.payments);
router.patch('/users/:id/verify', verifyToken, verifyAdmin, c.verify);
module.exports = router;
