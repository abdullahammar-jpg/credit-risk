import { angsuran } from './ekonomi'
import type { Isian, Konstanta } from './jenis'

const HURUF = 'ABCDEFG'
const RUMAH = ['MORTGAGE', 'RENT', 'OWN']
const TUJUAN = [
  'debt_consolidation', 'credit_card', 'home_improvement', 'other', 'major_purchase', 'small_business',
  'medical', 'car', 'moving', 'vacation', 'house', 'wedding',
]
const VERIFIKASI = ['Source Verified', 'Not Verified', 'Verified']

const penanda = (pilihan: string[], nilai: string) => pilihan.map((p) => (p === nilai ? 1 : 0))

export const nomorSubGrade = (s: string) => HURUF.indexOf(s[0]) * 5 + Number(s[1])

export const cicilanBulanan = (isian: Isian) => angsuran(isian.int_rate / 1200) * isian.loan_amnt

/** Urutan harus sama dengan FITUR di model/latih_ekspor.py. Nilai kosong ditulis NaN. */
export function buatFitur(d: Isian, k: Konstanta): number[] {
  const gaji = Math.max(d.annual_inc, 1)
  const cicilan = cicilanBulanan(d)
  const cicilanPerGaji = (cicilan * 12) / gaji
  return [
    d.loan_amnt,
    d.annual_inc,
    Math.min(d.loan_amnt / gaji, 2),
    d.dti,
    d.fico_range_low,
    d.delinq_2yrs,
    d.lama_kerja ?? NaN,
    d.lama_kerja === null ? 1 : 0,
    ...penanda(RUMAH, d.home_ownership),
    ...penanda(TUJUAN, d.purpose),
    ...penanda(VERIFIKASI, d.verification_status),
    d.inq_last_6mths,
    d.open_acc,
    d.total_acc,
    d.pub_rec,
    d.revol_bal,
    d.revol_util,
    d.umur_kredit,
    d.open_acc / Math.max(d.total_acc, 1),
    d.revol_bal / gaji,
    d.int_rate,
    nomorSubGrade(d.sub_grade),
    cicilan,
    cicilanPerGaji,
    d.dti + 100 * cicilanPerGaji,
    (gaji * (1 - d.dti / 100)) / 12 - cicilan,
    d.int_rate - k.acuanBunga,
  ].map(Math.fround) // model dilatih dengan presisi float32
}
