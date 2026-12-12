import { X, Printer, FileText, CheckCircle2 } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { formatPEN, formatFechaLima, formatHoraLima } from '../utils/formato'

export default function ComprobanteModal({ pedido, onCerrar }) {
  if (!pedido) return null

  const pago = pedido.pagos?.[0] || null
  const comp = pago?.metadatosNoSensibles?.comprobanteElectronico || null
  const tipo = comp?.tipo || (pago?.comprobante?.startsWith('F') ? 'FACTURA' : 'BOLETA')
  const serieNumero = comp?.serieNumero || pago?.comprobante || `B001-${pedido.codigo}`
  const total = Number(comp?.total ?? pedido.total ?? 0)
  const opGravada = Number(comp?.opGravada ?? (total / 1.18))
  const igv = Number(comp?.igv ?? (total - opGravada))
  const fechaIso = comp?.fechaEmision || pago?.confirmadoEn || pedido.fechaCreacion

  const qrData = [
    comp?.emisor?.ruc || '20601234567',
    tipo === 'FACTURA' ? '01' : '03',
    serieNumero,
    igv.toFixed(2),
    total.toFixed(2),
    fechaIso
  ].join('|')

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1411]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0">
      <div className="bg-white text-[#1A1411] rounded-2xl max-w-md w-full shadow-2xl border border-[#1A1411]/15 overflow-hidden print:shadow-none print:border-0 print:max-w-full">
        {/* Barra superior de acciones (oculta al imprimir) */}
        <div className="px-5 py-3 bg-[#17120F] text-[#FAF6F0] flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <FileText className="w-4 h-4 text-[#C89B3C]" />
            <span>Comprobante Electrónico</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-[#B84A27] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#96381A]"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
            <button
              type="button"
              onClick={onCerrar}
              className="p-1.5 rounded-lg hover:bg-white/10"
              aria-label="Cerrar comprobante"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cuerpo del Comprobante Electrónico Peruano */}
        <div id="comprobante-imprimible" className="p-6 space-y-4 text-xs">
          {/* Emisor y Recuadro SUNAT */}
          <div className="text-center space-y-1 border-b border-dashed border-[#1A1411]/20 pb-4">
            <h2 className="font-display font-bold text-lg tracking-tight">
              {comp?.emisor?.razonSocial || 'SABORES MILENARIOS S.A.C.'}
            </h2>
            <p className="text-[11px] text-[#1A1411]/70">
              RUC: {comp?.emisor?.ruc || '20601234567'}
            </p>
            <p className="text-[11px] text-[#1A1411]/65">
              {comp?.emisor?.direccion || 'Av. Grau 450, Barranco, Lima - Perú'}
            </p>
            <div className="mt-3 inline-block px-4 py-2 rounded-xl border-2 border-[#1A1411] bg-[#FAF6F0]">
              <p className="font-bold text-[11px] uppercase tracking-wider">
                {tipo === 'FACTURA' ? 'Factura Electrónica' : 'Boleta de Venta Electrónica'}
              </p>
              <p className="font-mono font-bold text-sm mt-0.5">{serieNumero}</p>
            </div>
          </div>

          {/* Datos de operación y cliente */}
          <div className="space-y-1.5 border-b border-dashed border-[#1A1411]/20 pb-3 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#1A1411]/60">Fecha / Hora:</span>
              <span className="font-semibold tabular-nums">
                {formatFechaLima(fechaIso)} • {formatHoraLima(fechaIso)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#1A1411]/60">Pedido / Mesa:</span>
              <span className="font-semibold">{pedido.codigo} • {pedido.mesa?.codigo || 'Salón'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#1A1411]/60">Método de pago:</span>
              <span className="font-semibold">{comp?.metodoPago || pago?.metodo || 'YAPE'}</span>
            </div>
            <div className="flex justify-between gap-3 pt-1">
              <span className="text-[#1A1411]/60 shrink-0">Cliente:</span>
              <span className="font-semibold text-right">{comp?.cliente?.nombre || 'Cliente Varios'}</span>
            </div>
            {comp?.cliente?.numeroDocumento && comp.cliente.numeroDocumento !== '-' && (
              <div className="flex justify-between">
                <span className="text-[#1A1411]/60">{comp.cliente.tipoDocumento}:</span>
                <span className="font-mono font-semibold">{comp.cliente.numeroDocumento}</span>
              </div>
            )}
            {tipo === 'FACTURA' && comp?.cliente?.direccionFiscal && (
              <div className="flex justify-between gap-3">
                <span className="text-[#1A1411]/60 shrink-0">Dirección:</span>
                <span className="text-right">{comp.cliente.direccionFiscal}</span>
              </div>
            )}
          </div>

          {/* Detalle de platos */}
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-[#1A1411]/15 text-[#1A1411]/60 text-left">
                <th className="py-1.5">Cant.</th>
                <th className="py-1.5">Descripción</th>
                <th className="py-1.5 text-right">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1411]/8">
              {(pedido.detalles || []).map((d) => (
                <tr key={d.id}>
                  <td className="py-1.5 font-semibold tabular-nums">{d.cantidad}</td>
                  <td className="py-1.5 pr-2">{d.nombrePlato}</td>
                  <td className="py-1.5 text-right font-semibold tabular-nums">{formatPEN(d.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totales con IGV 18% */}
          <div className="border-t border-dashed border-[#1A1411]/20 pt-3 space-y-1 text-[11px]">
            {Number(pedido.descuento || 0) > 0 && (
              <div className="flex justify-between text-[#3E5641] font-semibold">
                <span>Descuento promocional</span>
                <span className="tabular-nums">- {formatPEN(pedido.descuento)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#1A1411]/65">Op. Gravada</span>
              <span className="tabular-nums">{formatPEN(opGravada)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#1A1411]/65">IGV (18%)</span>
              <span className="tabular-nums">{formatPEN(igv)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-[#1A1411]/15">
              <span>IMPORTE TOTAL</span>
              <span className="text-[#B84A27] tabular-nums">{formatPEN(total)}</span>
            </div>
          </div>

          {/* QR Representación Impresa */}
          <div className="pt-2 flex flex-col items-center gap-2 text-center border-t border-dashed border-[#1A1411]/20">
            <div className="p-2 bg-white border border-[#1A1411]/10 rounded-xl">
              <QRCodeSVG value={qrData} size={84} />
            </div>
            <p className="text-[10px] text-[#1A1411]/60 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#3E5641]" />
              Representación impresa del comprobante electrónico
            </p>
            {pago?.esSimulado !== false && (
              <p className="text-[10px] text-[#1A1411]/45">
                Comprobante emitido en entorno académico de demostración.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
