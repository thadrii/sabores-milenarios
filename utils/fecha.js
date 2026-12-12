function getFechaLimaISO(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  return formatter.format(date) // YYYY-MM-DD
}

function getFechaLimaDate(dateInput) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return new Date(`${dateInput.trim()}T00:00:00.000Z`)
  }
  return new Date(`${getFechaLimaISO() }T00:00:00.000Z`)
}

function formatearFechaHoraLima(date) {
  if (!date) return ''
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(date))
}

module.exports = {
  getFechaLimaISO,
  getFechaLimaDate,
  formatearFechaHoraLima
}
