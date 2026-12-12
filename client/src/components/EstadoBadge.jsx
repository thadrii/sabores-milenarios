const ESTADOS_PEDIDO = {
  PENDIENTE_PAGO: { label: 'Pendiente de pago', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  CONFIRMADO: { label: 'Confirmado', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  EN_PREPARACION: { label: 'En preparación', cls: 'bg-[#B84A27]/15 text-[#96381A] border-[#B84A27]/30' },
  LISTO: { label: 'Listo para entregar', cls: 'bg-[#3E5641]/15 text-[#3E5641] border-[#3E5641]/30' },
  ASIGNADO_A_MOZO: { label: 'En camino a mesa', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  ENTREGADO: { label: 'Entregado', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  CANCELADO: { label: 'Cancelado', cls: 'bg-rose-100 text-rose-800 border-rose-200' }
}

const ESTADOS_PAGO = {
  PENDIENTE: { label: 'Pago pendiente', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APROBADO: { label: 'Pago aprobado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  SIMULADO: { label: 'Pago simulado (Demo)', cls: 'bg-purple-50 text-purple-800 border-purple-200' },
  RECHAZADO: { label: 'Pago rechazado', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  REEMBOLSADO: { label: 'Reembolsado', cls: 'bg-stone-100 text-stone-700 border-stone-200' }
}

export function EstadoPedidoBadge({ estado }) {
  const cfg = ESTADOS_PEDIDO[estado] || { label: estado, cls: 'bg-stone-100 text-stone-700 border-stone-200' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

export function EstadoPagoBadge({ estado }) {
  const cfg = ESTADOS_PAGO[estado] || { label: estado, cls: 'bg-stone-100 text-stone-700 border-stone-200' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}
