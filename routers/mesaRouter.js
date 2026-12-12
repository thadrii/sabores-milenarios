const express = require('express')
const mesaController = require('../controllers/mesaController')
const { verifyToken, requireRoles } = require('../middlewares/auth')

const router = express.Router()

router.get('/', mesaController.getAllMesas)
router.get('/:codigo', mesaController.getMesaByCodigo)
router.post('/:codigo/sesion', mesaController.iniciarSesionMesa)
router.post('/:codigo/llamar-mozo', mesaController.llamarMozo)
router.patch('/:codigo/atender', verifyToken, requireRoles('MOZO', 'ADMIN'), mesaController.atenderLlamado)

module.exports = router
