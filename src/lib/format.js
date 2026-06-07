export const fmt = v => v == null ? '—' : new Intl.NumberFormat('en-GB', { style:'currency', currency:'GBP', maximumFractionDigits:0 }).format(v)
export const today = () => new Date().toISOString().slice(0,10)
export const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }) : '—'
