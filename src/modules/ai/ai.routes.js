const router = require('express').Router();
const c = require('./ai.controller');
const { verifyToken } = require('../../middleware/auth');
router.post('/assistant', verifyToken, c.assistant);
module.exports = router;
