function round2(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.round((num + Number.EPSILON) * 100) / 100
}

function formatPEN(value) {
  return `S/ ${round2(value).toFixed(2)}`
}

module.exports = {
  round2,
  formatPEN
}
