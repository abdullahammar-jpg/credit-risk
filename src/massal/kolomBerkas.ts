import { SEMUA_KOLOM, TIDAK_DIKETAHUI, type Kolom, type NamaKolom } from '../kalkulator/kolom'

export const KOLOM_ID = 'applicant_id'

/** Judul kolom di file, sesuai urutan template. */
export const JUDUL: [judul: string, nama: NamaKolom][] = [
  ['loan_amount', 'loan_amnt'], ['purpose', 'purpose'], ['sub_grade', 'sub_grade'], ['interest_rate', 'int_rate'],
  ['annual_income', 'annual_inc'], ['dti', 'dti'], ['income_verification', 'verification_status'], ['years_in_job', 'lama_kerja'],
  ['home_ownership', 'home_ownership'], ['fico_score', 'fico_range_low'], ['credit_history_years', 'umur_kredit'],
  ['open_accounts', 'open_acc'], ['total_accounts', 'total_acc'], ['card_balance', 'revol_bal'], ['credit_limit_used', 'revol_util'],
  ['inquiries_6m', 'inq_last_6mths'], ['late_payments_2y', 'delinq_2yrs'], ['public_records', 'pub_rec'],
]

export const KOLOM = Object.fromEntries(SEMUA_KOLOM.map((k) => [k.nama, k])) as Record<NamaKolom, Kolom>

const ratakan = (s: string) => s.trim().toLowerCase().replace(/[\s_]+/g, ' ')
const KAMUS = Object.fromEntries(
  SEMUA_KOLOM.flatMap((k) => (k.jenis === 'pilihan' ? [[k.nama, new Map(k.pilihan.flatMap(([v, teks]) => [[ratakan(v), v], [ratakan(teks), v]]))]] : [])),
) as Partial<Record<NamaKolom, Map<string, string>>>

/** Menerima teks di layar maupun kode data, tanpa peduli huruf besar. Tidak dikenal berarti null. */
export function bacaPilihan(nama: NamaKolom, teks: string): string | null {
  const t = ratakan(teks)
  if (nama === 'lama_kerja') {
    if (t === 'unknown') return TIDAK_DIKETAHUI
    const tahun = /^(\d+)(?:[.,]0+)?(\+?)$/.exec(t)
    if (tahun) return Number(tahun[1]) < 10 && !tahun[2] ? String(Number(tahun[1])) : Number(tahun[1]) === 10 ? '10' : null
  }
  return KAMUS[nama]?.get(t) ?? null
}

export function bantuanPilihan(nama: NamaKolom): string {
  if (nama === 'sub_grade') return 'Use A1 to G5.'
  if (nama === 'lama_kerja') return 'Use 0 to 10, 10+, or unknown.'
  const k = KOLOM[nama]
  return k.jenis === 'pilihan' ? `Use ${k.pilihan.map(([, teks]) => teks).join(', ')}.` : ''
}
