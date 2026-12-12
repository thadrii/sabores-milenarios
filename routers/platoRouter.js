const express = require('express')
const { z } = require('zod')
const platoController = require('../controllers/platoController')
const { verifyToken, requireAdmin } = require('../middlewares/auth')
const { validate } = require('../middlewares/validate')

const router = express.Router()

const platoSchema = z.object({
  nombre: z.string().trim().min(2).max(100),
  descripcion: z.string().trim().min(5).max(500),
  precioBase: z.coerce.number().positive(),
  imagenUrl: z.string().trim().min(1, 'Debe indicar una URL o ruta de imagen'),
  ingredientes: z.array(z.string()).optional().default([]),
  alergenos: z.array(z.string()).optional().default([]),
  etiquetas: z.array(z.string()).optional().default([]),
  tiempoPrepMin: z.coerce.number().int().min(1).max(120).optional().default(12),
  recomendadoChef: z.boolean().optional().default(false),
  activo: z.boolean().optional().default(true),
  categoriaId: z.string().uuid()
})

router.get('/categorias', platoController.listarCategorias)
router.get('/', platoController.listarPlatos)
router.get('/:id', platoController.obtenerPlato)
router.post('/', verifyToken, requireAdmin, validate(platoSchema), platoController.crearPlato)
router.put('/:id', verifyToken, requireAdmin, validate(platoSchema.partial()), platoController.actualizarPlato)
router.delete('/:id', verifyToken, requireAdmin, platoController.eliminarPlato)

module.exports = router
