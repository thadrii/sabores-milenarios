export function formatPEN(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 'S/ 0.00'
  return `S/ ${num.toFixed(2)}`
}

export function formatHoraLima(dateStr) {
  if (!dateStr) return ''
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(dateStr))
}

export function formatFechaLima(dateStr) {
  if (!dateStr) return ''
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'medium'
  }).format(new Date(dateStr))
}

export function minutosTranscurridos(dateStr) {
  if (!dateStr) return 0
  return Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000))
}
