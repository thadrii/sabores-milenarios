const crypto = require('crypto')

class DemoPaymentProvider {
  get name() {
    return 'DEMO'
  }

  async procesarPago({ monto, moneda = 'PEN', metodo = 'SIMULADO', pedidoCodigo }) {
    const sufijo = crypto.randomBytes(3).toString('hex').toUpperCase()
    return {
      aprobado: true,
      esSimulado: true,
      proveedor: 'DEMO',
      metodo: ['YAPE', 'PLIN', 'TARJETA', 'EFECTIVO', 'SIMULADO'].includes(metodo) ? metodo : 'SIMULADO',
      estado: 'SIMULADO',
      referenciaExterna: `DEMO-TX-${sufijo}`,
      comprobante: `SIM-${pedidoCodigo}-${sufijo}`,
      metadatosNoSensibles: {
        modo: 'DEMOSTRACION',
        moneda,
        monto,
        nota: 'Transacción simulada sin cargo real'
      }
    }
  }
}

module.exports = DemoPaymentProvider
