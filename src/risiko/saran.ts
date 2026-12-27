import { dolar } from '../format'
import { FAKTOR_SEDANG } from './faktor'
import type { Hasil, Isian } from './jenis'

const BUKTI_PENGHASILAN = ['Repayment burden', 'Income', 'Income verification']

/** Aturan yang ditulis sendiri, bukan keluaran model. Kosong berarti tidak ada yang perlu dicek. */
function saranFaktor(nama: string, d: Isian, cicilan: string): string | undefined {
  const belumVerifikasi = d.verification_status === 'Not Verified'
  switch (nama) {
    case 'Rate and sub-grade': return "Check that the sub-grade still matches the applicant's latest credit report."
    case 'Repayment burden': return belumVerifikasi
      ? `Get proof of income, then check that ${cicilan} a month fits after existing debts.`
      : `Check that ${cicilan} a month fits the applicant's budget after existing debts.`
    case 'Loan size': return 'Ask how the applicant arrived at this amount.'
    case 'Income': return 'Check that income is stable, using recent payslips or tax returns.'
    case 'Income verification': return belumVerifikasi ? 'Get proof of income, such as payslips or tax returns.' : undefined
    case 'FICO score': return 'Review the credit report for what is holding the score down.'
    case 'Late payments and public records': return 'Ask what caused the late payments or public records, and if they are resolved.'
    case 'Recent credit inquiries': return 'Ask what the recent credit applications were for, and if any new loans were opened.'
    case 'Credit accounts': return 'Review open accounts for debts missing from the application.'
    case 'Credit card usage': return 'Ask for recent card statements to see if balances are rising or falling.'
    case 'Length of credit history': return 'Ask for other payment records, such as rent or utility bills.'
    case 'Time in job': return d.lama_kerja === null
      ? 'Ask how long the applicant has been in their current job.'
      : 'Confirm current employment, and ask about earlier jobs.'
    case 'Loan purpose': return d.purpose === 'small_business' ? 'Ask for recent business cash flow.' : 'Confirm what the loan will pay for.'
  }
}

/** Yang perlu dicek analis pada Review dan Decline, dari faktor terkuat. */
export function buatSaran(isian: Isian, { jalur, cicilan, menaikkan }: Pick<Hasil, 'jalur' | 'cicilan' | 'menaikkan'>): string[] {
  if (jalur === 'setujui') return []
  const nama = menaikkan.filter((f) => f.nilai >= FAKTOR_SEDANG).map((f) => f.nama)
  // Tanpa verifikasi, ketiga faktor ini sama-sama meminta bukti penghasilan. Cukup satu, yang paling lengkap.
  const bukti = isian.verification_status === 'Not Verified' ? BUKTI_PENGHASILAN.find((n) => nama.includes(n)) : undefined
  return nama
    .filter((n) => !bukti || n === bukti || !BUKTI_PENGHASILAN.includes(n))
    .flatMap((n) => saranFaktor(n, isian, dolar(cicilan)) ?? [])
}
