const router = require('express').Router();
const auth = require('../middlewares/autenticar');
const c = require('../controllers/userController');
router.use(auth);
router.get('/me', c.me);
router.put('/me', c.atualizar);
router.get('/', c.listar);
router.post('/:id/seguir', c.seguir);
module.exports = router;
