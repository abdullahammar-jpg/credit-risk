import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONTOH } from '../../kalkulator/contoh'
import { periksa } from '../../kalkulator/validasi'
import { FAKTOR_SEDANG, NAMA_FAKTOR } from '../faktor'
import type { BerkasModel, Isian } from '../jenis'
import { nilai } from '../nilai'
import { buatSaran } from '../saran'

const baca = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const berkas: BerkasModel = { model: baca('public/model/model.json'), konstanta: baca('public/model/konstanta.json'), metrik: baca('public/model/metrik.json') }
const acuan: { isian: Isian }[] = baca('src/risiko/__tests__/acuan_python.json')
const isian = (i: number) => periksa(CONTOH[i].formulir, berkas.konstanta).isian!
const [, bimo, raka] = [0, 1, 2].map(isian)
const faktor = (...nama: string[]) => nama.map((n, i) => ({ nama: n, nilai: 0.9 - i * 0.1 }))
const saran = (d: Partial<Isian>, ...nama: string[]) => buatSaran({ ...bimo, ...d }, { jalur: 'tolak', cicilan: 475.6, menaikkan: faktor(...nama) })

describe('saran untuk analis', () => {
  it('ketiga contoh', () => {
    expect(nilai(isian(0), berkas).saran).toEqual([])
    expect(nilai(bimo, berkas).saran).toEqual([
      "Check that the sub-grade still matches the applicant's latest credit report.",
      "Check that $476 a month fits the applicant's budget after existing debts.",
    ])
    expect(nilai(raka, berkas).saran).toEqual([
      "Check that the sub-grade still matches the applicant's latest credit report.",
      "Check that $705 a month fits the applicant's budget after existing debts.",
      'Ask for recent business cash flow.',
    ])
  })

  it('hanya untuk Review dan Decline, dan hanya faktor moderate ke atas', () => {
    const menaikkan = [{ nama: 'Loan size', nilai: FAKTOR_SEDANG }, { nama: 'FICO score', nilai: FAKTOR_SEDANG - 1e-9 }]
    expect(buatSaran(bimo, { jalur: 'setujui', cicilan: 1, menaikkan })).toEqual([])
    for (const jalur of ['tinjau', 'tolak'] as const) expect(buatSaran(bimo, { jalur, cicilan: 1, menaikkan })).toEqual(['Ask how the applicant arrived at this amount.'])
  })

  it('kalimatnya mengikuti data nasabah', () => {
    expect(saran({ lama_kerja: null }, 'Time in job')).toEqual(['Ask how long the applicant has been in their current job.'])
    expect(saran({ lama_kerja: 1 }, 'Time in job')).toEqual(['Confirm current employment, and ask about earlier jobs.'])
    expect(saran({ purpose: 'small_business' }, 'Loan purpose')).toEqual(['Ask for recent business cash flow.'])
    expect(saran({ purpose: 'medical' }, 'Loan purpose')).toEqual(['Confirm what the loan will pay for.'])
    expect(saran({ verification_status: 'Not Verified' }, 'Repayment burden')).toEqual(['Get proof of income, then check that $476 a month fits after existing debts.'])
  })

  it('bukti penghasilan diminta sekali, dan tidak diminta lagi bila sudah diverifikasi', () => {
    const belum = { verification_status: 'Not Verified' }
    expect(saran(belum, 'Repayment burden', 'Income verification', 'Income')).toHaveLength(1)
    expect(saran(belum, 'Income verification', 'Repayment burden')).toEqual(['Get proof of income, then check that $476 a month fits after existing debts.'])
    expect(saran({ verification_status: 'Verified' }, 'Income verification')).toEqual([])
  })

  it('setiap faktor punya saran, kecuali kepemilikan rumah', () => {
    const tanpa = NAMA_FAKTOR.filter((n) => saran({ verification_status: 'Not Verified' }, n).length === 0)
    expect(tanpa).toEqual(['Home ownership'])
  })

  it('500 contoh acuan: paling banyak tiga, tanpa pengulangan', () => {
    for (const a of acuan) {
      const h = nilai(a.isian, berkas)
      expect(h.saran.length).toBeLessThanOrEqual(3)
      expect(new Set(h.saran).size).toBe(h.saran.length)
      if (h.jalur === 'setujui') expect(h.saran).toEqual([])
      // Catatan yang bersih tidak boleh ditanyakan.
      const teks = h.saran.join(' ')
      if (a.isian.inq_last_6mths === 0) expect(teks).not.toContain('credit applications')
      if (a.isian.delinq_2yrs + a.isian.pub_rec === 0) expect(teks).not.toContain('late payments')
    }
  })
})
