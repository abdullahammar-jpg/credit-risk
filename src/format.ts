const buat = (o: Intl.NumberFormatOptions) => new Intl.NumberFormat('en-US', o)

export const angka = (v: number) => buat({ maximumFractionDigits: 2 }).format(v)
export const persen = (v: number, desimal = 1) =>
  `${buat({ minimumFractionDigits: desimal, maximumFractionDigits: desimal }).format(v * 100)}%`
export const dolar = (v: number) => `$${buat({ maximumFractionDigits: 0 }).format(v)}`
export const desimal = (v: number, n = 3) => buat({ minimumFractionDigits: n, maximumFractionDigits: n }).format(v)
