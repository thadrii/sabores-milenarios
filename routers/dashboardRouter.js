const express = require('express')
const dashboardController = require('../controllers/dashboardController')
const { verifyToken, requireAdmin } = require('../middlewares/auth')

const router = express.Router()

router.use(verifyToken, requireAdmin)
router.get('/resumen', dashboardController.getResumen)
router.get('/exportar-csv', dashboardController.exportarCSV)

module.exports = router
