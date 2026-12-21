const router = require('express').Router();
const c = require('./crop.controller');
const { verifyToken, verifyAdmin } = require('../../middleware/auth');
router.get('/', c.list);
router.post('/', verifyToken, verifyAdmin, c.create);
router.patch('/:id', verifyToken, verifyAdmin, c.update);
router.delete('/:id', verifyToken, verifyAdmin, c.remove);
module.exports = router;
