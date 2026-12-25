import type { Formulir } from './kolom'

/** Nasabah fiktif. Jalurnya dihitung model; uji otomatis memastikan ketiganya berbeda. */
export const CONTOH: { nama: string; ringkasan: string; formulir: Formulir }[] = [
  {
    nama: 'Nadia', ringkasan: 'Home improvement, $10,000',
    formulir: {
      loan_amnt: '10,000', sub_grade: 'A4', int_rate: '7.35', purpose: 'home_improvement', annual_inc: '92,000', lama_kerja: '10',
      home_ownership: 'MORTGAGE', verification_status: 'Not Verified', dti: '12', fico_range_low: '745', delinq_2yrs: '0', inq_last_6mths: '0',
      open_acc: '11', total_acc: '27', pub_rec: '0', revol_bal: '9,500', revol_util: '24', umur_kredit: '19',
    },
  },
  {
    nama: 'Bimo', ringkasan: 'Debt consolidation, $14,000',
    formulir: {
      loan_amnt: '14,000', sub_grade: 'C2', int_rate: '13.59', purpose: 'debt_consolidation', annual_inc: '58,000', lama_kerja: '3',
      home_ownership: 'RENT', verification_status: 'Source Verified', dti: '23', fico_range_low: '680', delinq_2yrs: '0', inq_last_6mths: '1',
      open_acc: '12', total_acc: '22', pub_rec: '0', revol_bal: '13,200', revol_util: '58', umur_kredit: '11',
    },
  },
  {
    nama: 'Raka', ringkasan: 'Small business, $18,000',
    formulir: {
      loan_amnt: '18,000', sub_grade: 'E2', int_rate: '23.88', purpose: 'small_business', annual_inc: '42,000', lama_kerja: '1',
      home_ownership: 'RENT', verification_status: 'Verified', dti: '29', fico_range_low: '665', delinq_2yrs: '1', inq_last_6mths: '3',
      open_acc: '14', total_acc: '19', pub_rec: '0', revol_bal: '16,800', revol_util: '79', umur_kredit: '6',
    },
  },
]
