export type Jalur = 'setujui' | 'tinjau' | 'tolak'

/** Data satu calon nasabah. Nama kolom sama dengan data latih. */
export interface Isian {
  loan_amnt: number
  sub_grade: string
  int_rate: number
  purpose: string
  annual_inc: number
  /** null berarti tidak diketahui, kategori yang dikenal model. */
  lama_kerja: number | null
  home_ownership: string
  verification_status: string
  dti: number
  fico_range_low: number
  delinq_2yrs: number
  inq_last_6mths: number
  open_acc: number
  total_acc: number
  pub_rec: number
  revol_bal: number
  revol_util: number
  umur_kredit: number
}

export interface Pohon {
  kiri: number[]
  kanan: number[]
  fitur: number[]
  /** Batas pemisah pada cabang, nilai keluaran pada daun. */
  nilai: number[]
  kosongKiri: number[]
  bobot: number[]
}

export interface Model {
  fitur: string[]
  marginDasar: number
  pohon: Pohon[]
}

export interface Konstanta {
  batasTinjau: number
  batasTolak: number
  lgd: number
  faktorUntung: number
  biayaDana: number
  acuanBunga: number
  bungaSubGrade: Record<string, number>
  rentangUmum: Record<string, [number, number]>
}

export interface Metrik {
  tahunUji: number
  jumlahUji: number
  aucModel: number
  aucSubGrade: number
  selisihAuc: [number, number]
  samaDenganPeringkatBulanan: number
  rasioRugiTerburuk: number
  macetSemua: number
  /** Porsi gagal bayar yang tertangkap bila 0..100% pinjaman paling berisiko ditahan. */
  kurva: Record<'model' | 'subGrade' | 'jalur', number[]>
  jalur: { nama: Jalur; porsi: number; macet12: number }[]
  desil: { sampaiPd: number; pd: number; macet: number }[]
  penghasilan: Record<'terendah' | 'tertinggi', { baikTertahan: number; macet12: number }>
}

export interface BerkasModel {
  model: Model
  konstanta: Konstanta
  metrik: Metrik
}

export interface Faktor {
  nama: string
  /** Kontribusi dalam log-odds; positif berarti menaikkan risiko. */
  nilai: number
}

export interface Hasil {
  /** Data pengajuan yang jelas menaikkan risiko nasabah ini. */
  berisiko: (keyof Isian)[]
  pd12: number
  pd36: number
  skor: number
  paparan: number
  jalur: Jalur
  kerugian: number
  cicilan: number
  /** Kelompok pembanding di data uji. `sampai` null berarti kelompok paling berisiko, tanpa batas atas. */
  pembanding: { dari: number; sampai: number | null; macet: number }
  menaikkan: Faktor[]
  menurunkan: Faktor[]
  /** Yang perlu dicek analis, dari faktor terkuat. Kosong untuk Approve. */
  saran: string[]
}
