const router = require('express').Router();
const c = require('./order.controller');
const { verifyToken, verifyUser } = require('../../middleware/auth');
router.post('/', verifyToken, verifyUser, c.create);
router.get('/my', verifyToken, verifyUser, c.mine);
router.get('/stats', verifyToken, verifyUser, c.stats);

router.patch('/:id/cancel', verifyToken, verifyUser, c.cancel);
module.exports = router;
