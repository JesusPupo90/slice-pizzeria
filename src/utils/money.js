export function formatCop(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '$ 0'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}
