function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source])
    if (!result.success) {
      const primerError = result.error.issues[0]
      return res.status(400).json({
        message: primerError ? primerError.message : 'Datos de entrada inválidos',
        errores: result.error.issues.map((i) => ({
          campo: i.path.join('.'),
          mensaje: i.message
        }))
      })
    }
    req[source] = result.data
    next()
  }
}

module.exports = { validate }
