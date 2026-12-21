const router = require('express').Router();
const { verifyToken, verifyOperatorRole } = require('../../middleware/auth');
const c = require('./operator.controller');
router.get('/stats', verifyToken, verifyOperatorRole, c.stats);
module.exports = router;
