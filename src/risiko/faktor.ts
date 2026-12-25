import type { Faktor, Model } from './jenis'

const KELOMPOK: Record<string, string[]> = {
  'Rate and sub-grade': ['int_rate', 'sub_grade_num', 'bunga_relatif'],
  'Repayment burden': ['installment', 'cicilan_per_gaji', 'dti', 'dti_total', 'sisa_gaji'],
  'Loan size': ['loan_amnt', 'pinjaman_per_gaji'],
  Income: ['annual_inc'],
  'FICO score': ['fico_range_low'],
  'Late payments and public records': ['delinq_2yrs', 'pub_rec'],
  'Recent credit inquiries': ['inq_last_6mths'],
  'Credit accounts': ['open_acc', 'total_acc', 'porsi_akun_aktif'],
  'Credit card usage': ['revol_bal', 'revol_util', 'utang_kartu_per_gaji'],
  'Length of credit history': ['umur_kredit'],
  'Time in job': ['lama_kerja', 'kerja_kosong'],
}
const AWALAN: Record<string, string> = {
  'home_ownership=': 'Home ownership',
  'purpose=': 'Loan purpose',
  'verification_status=': 'Income verification',
}

export const NAMA_FAKTOR = [...Object.keys(KELOMPOK), ...Object.values(AWALAN)]

function namaFaktor(fitur: string): string {
  for (const [nama, isi] of Object.entries(KELOMPOK)) if (isi.includes(fitur)) return nama
  for (const [awal, nama] of Object.entries(AWALAN)) if (fitur.startsWith(awal)) return nama
  throw new Error(`Fitur tanpa kelompok: ${fitur}`)
}

/** Menggabungkan kontribusi fitur turunan ke faktor yang dikenal analis. */
export function kelompokkan(model: Model, kontribusi: number[]): Faktor[] {
  const total = new Map<string, number>()
  model.fitur.forEach((f, i) => {
    if (f === 'interval') return
    const nama = namaFaktor(f)
    total.set(nama, (total.get(nama) ?? 0) + kontribusi[i])
  })
  return [...total].map(([nama, nilai]) => ({ nama, nilai }))
}
