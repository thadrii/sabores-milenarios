import { useState, useRef, useEffect } from 'react'
import { toast } from 'sonner'
import { Sparkles, Send, X, Plus, Bot, Info, CheckCircle2 } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { apiFetch } from '../../services/api'
import { formatPEN } from '../../utils/formato'

const SUGERENCIAS_POR_ROL = {
  CLIENTE: [
    '¿Qué me recomiendas hoy?',
    'Algo rápido y económico',
    '¿Qué bebidas tienen?',
    '¿Hay promociones vigentes?'
  ],
  CHEF: [
    'Resumen de pedidos activos en cocina',
    '¿Qué platos están en preparación?'
  ],
  MOZO: [
    '¿Qué pedidos están listos para entregar?',
    '¿Qué mesas están llamando?'
  ],
  ADMIN: [
    'Dame el resumen de ventas de hoy',
    '¿Cuáles son los platos más vendidos?'
  ]
}

export default function AsistenteDrawer({
  abierto,
  onCerrar,
  rol = 'CLIENTE',
  sesionToken = null,
  onAgregarPlato = null,
  onCarritoActualizado = null
}) {
  const [mensajes, setMensajes] = useState([
    {
      emisor: 'ASISTENTE',
      contenido:
        rol === 'CLIENTE'
          ? '¡Hola! Soy el sommelier y asistente de Sabores Milenarios. Puedo recomendarte platos según tu antojo, revisar ingredientes o agregar productos directamente a tu carrito.'
          : `¡Hola! Asistente operativo listo para apoyarte (${rol}). ¿Qué deseas consultar?`,
      productos: []
    }
  ])
  const [input, setInput] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [modoDemo, setModoDemo] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [mensajes, enviando])

  if (!abierto) return null

  const enviar = async (textoCustom) => {
    const texto = (textoCustom ?? input).trim()
    if (!texto || enviando) return

    const nuevosMensajes = [...mensajes, { emisor: 'USUARIO', contenido: texto }]
    setMensajes(nuevosMensajes)
    if (!textoCustom) setInput('')
    setEnviando(true)

    try {
      const headers = {}
      if (sesionToken) headers['x-sesion-token'] = sesionToken

      const data = await apiFetch('/api/asistente/conversar', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mensaje: texto,
          historial: nuevosMensajes.slice(-6).map((m) => ({ emisor: m.emisor, contenido: m.contenido }))
        })
      })

      setModoDemo(Boolean(data.modoDemo))
      if (data.carritoActualizado && onCarritoActualizado) {
        onCarritoActualizado(data.carritoActualizado)
        toast.success('El asistente actualizó tu comanda')
      }

      setMensajes((prev) => [
        ...prev,
        {
          emisor: 'ASISTENTE',
          contenido: data.mensaje,
          productos: data.productosRecomendados || [],
          proveedor: data.proveedorUsado,
          actualizoCarrito: Boolean(data.carritoActualizado)
        }
      ])
    } catch (err) {
      setMensajes((prev) => [
        ...prev,
        {
          emisor: 'ASISTENTE',
          contenido: `No pude procesar tu consulta en este momento (${err.message}).`,
          productos: []
        }
      ])
    } finally {
      setEnviando(false)
    }
  }

  const sugerencias = SUGERENCIAS_POR_ROL[rol] || SUGERENCIAS_POR_ROL.CLIENTE

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#241B15]/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#FAF6F0] h-full flex flex-col shadow-2xl border-l border-[#241B15]/10">
        {/* Header */}
        <div className="px-5 py-4 bg-[#241B15] text-[#FAF6F0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#B84A27] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-base leading-tight">Asistente Sabores Milenarios</h3>
              <p className="text-xs text-[#FAF6F0]/70">
                {modoDemo ? 'Modo Demostración (sin API key externa)' : 'Conectado al menú y sistema en tiempo real'}
              </p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Cerrar asistente"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {modoDemo && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>Modo Demostración activo: respuestas basadas en la lógica local y datos reales de la BD.</span>
          </div>
        )}

        {/* Mensajes */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {mensajes.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.emisor === 'USUARIO' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                  m.emisor === 'USUARIO'
                    ? 'bg-[#B84A27] text-white rounded-br-sm'
                    : 'bg-white text-[#241B15] border border-[#241B15]/10 rounded-bl-sm'
                }`}
              >
                {m.emisor === 'ASISTENTE' ? (
                  <>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#3E5641] mb-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      <span>Asistente</span>
                    </div>
                    <div className="prose prose-sm max-w-none text-[#241B15] space-y-2 [&>p]:my-0 [&>p+p]:mt-2 [&>ul]:my-1.5 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:my-1.5 [&>ol]:list-decimal [&>ol]:pl-4 [&_li]:my-0.5 [&_strong]:font-bold [&_strong]:text-[#241B15]">
                      <ReactMarkdown>{m.contenido}</ReactMarkdown>
                    </div>
                    {m.actualizoCarrito && (
                      <div className="mt-2 pt-1.5 border-t border-[#3E5641]/15 flex items-center gap-1 text-[11px] font-semibold text-[#3E5641]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Comanda actualizada</span>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="whitespace-pre-line">{m.contenido}</p>
                )}
              </div>

              {/* Tarjetas de platos recomendados */}
              {Array.isArray(m.productos) && m.productos.length > 0 && (
                <div className="mt-2 w-full space-y-2">
                  {m.productos.map((prod) => (
                    <div
                      key={prod.platoId || prod.id || prod.nombre}
                      className="flex items-center gap-3 bg-white border border-[#241B15]/10 rounded-xl p-2.5 shadow-xs"
                    >
                      {prod.imagenUrl && (
                        <img
                          src={prod.imagenUrl}
                          alt={prod.nombre}
                          className="w-14 h-14 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[#241B15] truncate">{prod.nombre}</p>
                        <p className="text-xs text-[#241B15]/60">
                          {formatPEN(prod.precio ?? prod.precioDia ?? prod.precioBase)} • {prod.tiempoPrepMin} min
                        </p>
                      </div>
                      {onAgregarPlato && prod.platoId && (
                        <button
                          onClick={() => onAgregarPlato(prod.platoId)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#3E5641] text-white text-xs font-semibold hover:bg-[#314534] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Agregar
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {enviando && (
            <div className="flex items-center gap-2 text-xs text-[#241B15]/60 px-2">
              <span className="w-2 h-2 rounded-full bg-[#B84A27] animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-[#B84A27] animate-bounce [animation-delay:0.15s]" />
              <span className="w-2 h-2 rounded-full bg-[#B84A27] animate-bounce [animation-delay:0.3s]" />
              <span>Consultando carta y cocina...</span>
            </div>
          )}
        </div>

        {/* Acciones rápidas */}
        <div className="px-4 py-2.5 border-t border-[#241B15]/10 bg-[#F3ECE1]/70 flex gap-2 overflow-x-auto no-scrollbar">
          {sugerencias.map((sug) => (
            <button
              key={sug}
              onClick={() => enviar(sug)}
              disabled={enviando}
              className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-white border border-[#241B15]/15 text-[#241B15] hover:border-[#B84A27] hover:text-[#B84A27] transition-colors"
            >
              {sug}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            enviar()
          }}
          className="p-3 bg-white border-t border-[#241B15]/10 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pregúntame sobre platos, ingredientes o tu pedido..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#241B15]/15 text-sm focus:outline-none focus:border-[#B84A27]"
          />
          <button
            type="submit"
            disabled={enviando || !input.trim()}
            className="p-2.5 rounded-xl bg-[#B84A27] text-white hover:bg-[#96381A] disabled:opacity-50 transition-colors"
            aria-label="Enviar mensaje"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
