const express = require('express')
const { z } = require('zod')
const authController = require('../controllers/authController')
const { verifyToken, requireAdmin } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const crearUsuarioSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(5).max(100),
  rol: z.enum(['ADMIN', 'CHEF', 'MOZO', 'CLIENTE'])
})

const actualizarUsuarioSchema = z.object({
  nombre: z.string().trim().min(2).max(80).optional(),
  rol: z.enum(['ADMIN', 'CHEF', 'MOZO', 'CLIENTE']).optional(),
  activo: z.boolean().optional(),
  password: z.string().min(5).max(100).optional()
})

router.use(verifyToken, requireAdmin)
router.get('/', authController.listarUsuarios)
router.post('/', validate(crearUsuarioSchema), authController.crearPersonal)
router.patch('/:id', validate(actualizarUsuarioSchema), authController.actualizarUsuario)

module.exports = router
