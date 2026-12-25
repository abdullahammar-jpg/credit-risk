export type NamaKolom =
  | 'loan_amnt' | 'sub_grade' | 'int_rate' | 'purpose'
  | 'annual_inc' | 'lama_kerja' | 'home_ownership' | 'verification_status' | 'dti'
  | 'fico_range_low' | 'delinq_2yrs' | 'inq_last_6mths' | 'open_acc' | 'total_acc'
  | 'pub_rec' | 'revol_bal' | 'revol_util' | 'umur_kredit'

export type Formulir = Record<NamaKolom, string>

interface Dasar { nama: NamaKolom; label: string; bantuan?: string }
export interface KolomAngka extends Dasar {
  jenis: 'angka'; min: number; maks: number; bulat?: boolean; satuan?: '$' | '%' | 'years'
  /** Isian utama yang ditampilkan besar. */
  besar?: boolean
  /** Nilai yang sering dipakai, tinggal diketuk: [nilai, teks]. */
  cepat?: [string, string][]
}
export interface KolomPilihan extends Dasar { jenis: 'pilihan'; tampilan: 'pil' | 'kartu' | 'kisi'; pilihan: [string, string][] }
export type Kolom = KolomAngka | KolomPilihan

export interface Langkah { judul: string; tanya: string; kolom: Kolom[] }

export const TIDAK_DIKETAHUI = 'tidak_diketahui'
export const FICO_MINIMAL = 660

const SUB_GRADE = [...'ABCDEFG'].flatMap((h) => [1, 2, 3, 4, 5].map((a): [string, string] => [`${h}${a}`, `${h}${a}`]))
const JUMLAH_KECIL: [string, string][] = [['0', 'None'], ['1', '1'], ['2', '2'], ['3', '3']]

export const LANGKAH: Langkah[] = [
  {
    judul: 'Loan', tanya: 'What loan are they applying for?',
    kolom: [
      { nama: 'loan_amnt', label: 'Loan amount', jenis: 'angka', satuan: '$', min: 1000, maks: 40000, besar: true,
        cepat: [['5,000', '$5,000'], ['10,000', '$10,000'], ['20,000', '$20,000'], ['35,000', '$35,000']] },
      { nama: 'purpose', label: 'Purpose', jenis: 'pilihan', tampilan: 'pil', pilihan: [
        ['debt_consolidation', 'Debt consolidation'], ['credit_card', 'Credit card payoff'], ['home_improvement', 'Home improvement'],
        ['major_purchase', 'Major purchase'], ['small_business', 'Small business'], ['medical', 'Medical costs'], ['car', 'Car'],
        ['moving', 'Moving'], ['vacation', 'Vacation'], ['house', 'Home purchase'], ['wedding', 'Wedding'], ['other', 'Other'],
      ] },
    ],
  },
  {
    judul: 'Rate', tanya: 'What rate would they pay?',
    kolom: [
      { nama: 'sub_grade', label: 'Sub-grade', jenis: 'pilihan', tampilan: 'kisi', pilihan: SUB_GRADE, bantuan: 'A1 is safest, G5 is riskiest. Fills in the rate for you.' },
      { nama: 'int_rate', label: 'Annual interest rate', jenis: 'angka', satuan: '%', min: 5, maks: 31 },
    ],
  },
  {
    judul: 'Income', tanya: 'What do they earn and owe?',
    kolom: [
      { nama: 'annual_inc', label: 'Annual income', jenis: 'angka', satuan: '$', min: 1, maks: 10_000_000 },
      { nama: 'dti', label: 'Debt-to-income ratio (DTI)', jenis: 'angka', satuan: '%', min: 0, maks: 100,
        bantuan: 'Monthly debt payments divided by monthly income. Leave out any mortgage and this loan.' },
      { nama: 'verification_status', label: 'Income verification', jenis: 'pilihan', tampilan: 'kartu', pilihan: [
        ['Verified', 'Income verified'], ['Source Verified', 'Source verified'], ['Not Verified', 'Not verified'],
      ] },
    ],
  },
  {
    judul: 'Job and home', tanya: 'What are their job and home like?',
    kolom: [
      { nama: 'lama_kerja', label: 'Time in current job', jenis: 'pilihan', tampilan: 'pil', pilihan: [
        ['0', 'Less than 1 year'], ...Array.from({ length: 9 }, (_, i): [string, string] => [`${i + 1}`, i === 0 ? '1 year' : `${i + 1} years`]),
        ['10', '10 years or more'], [TIDAK_DIKETAHUI, 'Unknown'],
      ] },
      { nama: 'home_ownership', label: 'Home ownership', jenis: 'pilihan', tampilan: 'kartu', pilihan: [
        ['MORTGAGE', 'Mortgage'], ['OWN', 'Owns outright'], ['RENT', 'Rents'],
      ] },
    ],
  },
  {
    judul: 'Credit history', tanya: 'What does their credit history look like?',
    kolom: [
      { nama: 'fico_range_low', label: 'FICO score', jenis: 'angka', min: FICO_MINIMAL, maks: 850, bulat: true, bantuan: '660 to 850.' },
      { nama: 'umur_kredit', label: 'Length of credit history', jenis: 'angka', satuan: 'years', min: 0, maks: 80 },
      { nama: 'open_acc', label: 'Open accounts', jenis: 'angka', min: 0, maks: 100, bulat: true },
      { nama: 'total_acc', label: 'Total accounts', jenis: 'angka', min: 1, maks: 200, bulat: true, bantuan: 'Including closed accounts.' },
    ],
  },
  {
    judul: 'Cards and records', tanya: 'Any card debt or missed payments?',
    kolom: [
      { nama: 'revol_bal', label: 'Credit card balance', jenis: 'angka', satuan: '$', min: 0, maks: 3_000_000 },
      { nama: 'revol_util', label: 'Credit limit used', jenis: 'angka', satuan: '%', min: 0, maks: 200 },
      { nama: 'inq_last_6mths', label: 'Credit inquiries, last 6 months', jenis: 'angka', min: 0, maks: 30, bulat: true, cepat: JUMLAH_KECIL },
      { nama: 'delinq_2yrs', label: 'Late payments, last 2 years', jenis: 'angka', min: 0, maks: 50, bulat: true, cepat: JUMLAH_KECIL, bantuan: 'More than 30 days overdue.' },
      { nama: 'pub_rec', label: 'Negative public records', jenis: 'angka', min: 0, maks: 100, bulat: true, cepat: JUMLAH_KECIL, bantuan: 'Such as bankruptcies or tax liens.' },
    ],
  },
]

export const SEMUA_KOLOM = LANGKAH.flatMap((l) => l.kolom)
export const FORMULIR_KOSONG = Object.fromEntries(SEMUA_KOLOM.map((k) => [k.nama, ''])) as Formulir
