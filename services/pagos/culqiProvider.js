const crypto = require('crypto')
const config = require('../../config')

class CulqiPaymentProvider {
  get name() {
    return 'CULQI'
  }

  isConfigured() {
    return Boolean(config.culqi.publicKey && config.culqi.secretKey)
  }

  async procesarPago({ monto, moneda = 'PEN', sourceId, email, metodo = 'TARJETA', pedidoCodigo }) {
    if (!this.isConfigured()) {
      const err = new Error('Culqi no está configurado (faltan CULQI_PUBLIC_KEY / CULQI_SECRET_KEY)')
      err.status = 503
      throw err
    }

    if (!sourceId || !email) {
      const err = new Error('Para pagar con Culqi se requiere sourceId (token/yape) y email')
      err.status = 400
      throw err
    }

    const amountInCents = Math.round(Number(monto) * 100)
    const response = await fetch('https://api.culqi.com/v2/charges', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.culqi.secretKey}`
      },
      body: JSON.stringify({
        amount: amountInCents,
        currency_code: moneda,
        email,
        source_id: sourceId,
        description: `Pedido ${pedidoCodigo} - Sabores Milenarios`
      })
    })

    const data = await response.json()
    if (!response.ok) {
      const err = new Error(data.user_message || data.merchant_message || 'Pago rechazado por Culqi')
      err.status = 402
      throw err
    }

    return {
      aprobado: true,
      esSimulado: false,
      proveedor: 'CULQI',
      metodo: metodo === 'YAPE' ? 'YAPE' : 'TARJETA',
      estado: 'APROBADO',
      referenciaExterna: data.id,
      comprobante: data.reference_code || data.id,
      metadatosNoSensibles: {
        outcome: data.outcome?.type || 'venta_exitosa',
        cardBrand: data.source?.iin?.card_brand || null
      }
    }
  }

  verificarWebhookFirma(rawBody, signatureHeader) {
    if (!config.culqi.webhookSecret || !signatureHeader) return false
    const expected = crypto
      .createHmac('sha256', config.culqi.webhookSecret)
      .update(rawBody)
      .digest('hex')
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signatureHeader)))
  }
}

module.exports = CulqiPaymentProvider
