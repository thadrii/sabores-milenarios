import { QRCodeSVG } from 'qrcode.react'
import { X, Printer, ExternalLink, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

export function MesaQRCard({ mesa, compact = false }) {
  const url = `${window.location.origin}/mesa/${mesa.codigo}`

  return (
    <div className="bg-white rounded-2xl border border-[#1A1411]/12 p-4 flex flex-col items-center text-center gap-3">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="font-display font-bold text-sm text-[#1A1411]">{mesa.codigo}</span>
        <span className="px-2 py-0.5 rounded-full bg-[#FAF6F0] border border-[#1A1411]/10 text-[10px] font-semibold text-[#1A1411]/70">
          Piso {mesa.piso} • {mesa.capacidad}p
        </span>
      </div>

      <div className="p-3 bg-white rounded-xl border border-[#1A1411]/10 shadow-xs">
        <QRCodeSVG
          value={url}
          size={compact ? 112 : 168}
          bgColor="#FFFFFF"
          fgColor="#1A1411"
          level="M"
        />
      </div>

      <p className="text-[11px] text-[#1A1411]/60 truncate w-full">{url}</p>

      <Link
        to={`/mesa/${mesa.codigo}`}
        className="w-full py-2 px-3 rounded-xl bg-[#1A1411] text-[#FAF6F0] text-xs font-semibold hover:bg-[#B84A27] transition-colors inline-flex items-center justify-center gap-1.5"
      >
        <span>Abrir carta de {mesa.codigo}</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </Link>
    </div>
  )
}

export default function MesaQRModal({ mesa, onCerrar }) {
  if (!mesa) return null
  const url = `${window.location.origin}/mesa/${mesa.codigo}`

  return (
    <div className="fixed inset-0 z-50 bg-[#1A1411]/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF6F0] rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-[#1A1411]/15 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B84A27]">
              Sabores Milenarios
            </span>
            <h3 className="font-display text-2xl font-bold text-[#1A1411]">{mesa.codigo}</h3>
            <p className="text-xs text-[#1A1411]/60 inline-flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5" /> Piso {mesa.piso} • Capacidad {mesa.capacidad} personas
            </p>
          </div>
          <button
            onClick={onCerrar}
            className="p-2 rounded-full hover:bg-[#1A1411]/10 text-[#1A1411]"
            aria-label="Cerrar modal QR"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#1A1411]/10 flex flex-col items-center gap-3 shadow-xs">
          <QRCodeSVG
            value={url}
            size={210}
            bgColor="#FFFFFF"
            fgColor="#1A1411"
            level="M"
          />
          <p className="text-xs font-medium text-[#1A1411]/70 text-center">
            Escanea con la cámara de tu celular para ver la carta del día y ordenar desde esta mesa.
          </p>
          <code className="text-[10px] bg-[#FAF6F0] px-2.5 py-1 rounded-lg text-[#1A1411]/70 break-all text-center">
            {url}
          </code>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-3 rounded-xl border border-[#1A1411]/20 bg-white text-[#1A1411] text-xs font-bold hover:bg-[#EFE7DA] inline-flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Imprimir QR
          </button>
          <Link
            to={`/mesa/${mesa.codigo}`}
            className="py-2.5 px-3 rounded-xl bg-[#B84A27] text-white text-xs font-bold hover:bg-[#96381A] inline-flex items-center justify-center gap-1.5"
          >
            Ir a mesa <ExternalLink className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
