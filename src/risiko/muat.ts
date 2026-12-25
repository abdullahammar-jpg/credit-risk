import type { BerkasModel } from './jenis'

export async function ambil<T>(nama: string): Promise<T> {
  const r = await fetch(`${import.meta.env.BASE_URL}model/${nama}.json`)
  if (!r.ok) throw new Error(`Gagal memuat ${nama}: ${r.status}`)
  return r.json() as Promise<T>
}

export async function muatBerkasModel(): Promise<BerkasModel> {
  const [model, konstanta, metrik] = await Promise.all([
    ambil<BerkasModel['model']>('model'),
    ambil<BerkasModel['konstanta']>('konstanta'),
    ambil<BerkasModel['metrik']>('metrik'),
  ])
  return { model, konstanta, metrik }
}
