const config = require('../../config')
const DemoPaymentProvider = require('./demoProvider')
const CulqiPaymentProvider = require('./culqiProvider')

function getPaymentProvider() {
  const culqi = new CulqiPaymentProvider()
  if (config.paymentProvider === 'culqi' && culqi.isConfigured()) {
    return culqi
  }
  return new DemoPaymentProvider()
}

function getPaymentStatusInfo() {
  const culqi = new CulqiPaymentProvider()
  const active = getPaymentProvider()
  return {
    proveedorActivo: active.name,
    esSimulado: active.name === 'DEMO',
    culqiConfigurado: culqi.isConfigured()
  }
}

module.exports = {
  getPaymentProvider,
  getPaymentStatusInfo
}
