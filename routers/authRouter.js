const express = require('express')
const { z } = require('zod')
const authController = require('../controllers/authController')
const { verifyToken } = require('../middlewares/auth')
const { authLimiter } = require('../middlewares/rateLimit')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const registerSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre es obligatorio').max(80),
  email: z.string().trim().email('Correo electrónico inválido'),
  password: z.string().min(5, 'La contraseña debe tener al menos 5 caracteres').max(100)
})

const loginSchema = z.object({
  email: z.string().trim().email('Correo inválido'),
  password: z.string().min(1, 'Contraseña requerida')
})

router.post('/register', authLimiter, validate(registerSchema), authController.register)
router.post('/login', authLimiter, validate(loginSchema), authController.login)
router.post('/refresh', authController.refresh)
router.get('/me', verifyToken, authController.me)

module.exports = router
