# Rencana pengerjaan: landing page dan kalkulator risiko kredit

> **Untuk pelaksana:** gunakan superpowers:executing-plans. Tugas dikerjakan berurutan di sesi ini.

**Tujuan:** website dua halaman yang memperkenalkan dan menjalankan model risiko kredit untuk satu calon nasabah.

**Arsitektur:** skrip Python melatih model ringkas lalu mengekspor JSON. Mesin TypeScript murni membaca JSON itu dan menghitung hasil di browser. Dua halaman React memakai mesin dan metrik yang sama.

**Teknologi:** Python 3.13, XGBoost 3.2, Vite 8, React 19, TypeScript, React Router, Motion 15, WebGL, Vitest, Playwright, axe.

**Spesifikasi:** `docs/superpowers/specs/2026-12-24-kalkulator-risiko-kredit-design.md`

## Batasan umum
- Notebook dan isi `data/` tidak diubah.
- Syarat model: AUC 12 bulan 2017 minimal 0,709 dan di atas sub-grade. Jika gagal, berhenti dan lapor.
- Selisih PD antara TypeScript dan Python maksimal 0,00001, dan jalur harus sama.
- Semua angka kinerja di halaman dibaca dari `public/model/metrik.json`.
- Warna, aturan kontras, dan aturan isian mengikuti spesifikasi bagian 5 dan 6.
- Data nasabah tidak dikirim dan tidak disimpan.
- Folder ini bukan repositori git, jadi langkah commit dilewati.

## Fokus tinjauan
1. Lama kerja "Tidak diketahui": mengikuti cabang nilai kosong pada pohon, bukan dianggap 0. (Tugas 2)
2. Angka dengan koma desimal, misalnya "12,5": dibaca 12,5, bukan 125. (Tugas 3)
3. Pemisah ribuan "10.000": dibaca sepuluh ribu, bukan 10. (Tugas 3)
4. Skor tepat di batas: masuk jalur yang lebih rendah risikonya. (Tugas 2)
5. Berkas model gagal dimuat: isian tetap ada dan bisa dicoba lagi. (Tugas 4)

## Tugas 1: model ringkas
**Berkas:** `model/latih_ekspor.py`, `public/model/{model,konstanta,metrik}.json`, `src/risiko/__tests__/acuan_python.json`

- [x] Latih pada data penuh dengan cutoff 1 Januari 2017.
- [x] Skrip berhenti sendiri bila syarat AUC tidak terpenuhi.
- [x] Ekspor 500 contoh acuan: 150 per jalur dan 50 dengan lama kerja kosong.

## Tugas 2: mesin risiko
**Berkas:** `src/risiko/{jenis,fitur,pohon,ekonomi,faktor,nilai}.ts`, uji di `src/risiko/__tests__/`

**Antarmuka:**
- `buatFitur(isian: Isian, k: Konstanta): number[]`, urutan sama dengan `model.fitur` tanpa `interval`
- `margin(model: Model, x: number[]): number` dan `kontribusi(model: Model, x: number[]): number[]`
- `ekonomi(hazard: number[], bunga: number, k: Konstanta): { untung: number; paparan: number }`
- `tentukanJalur(skor: number, k: Konstanta): 'setujui' | 'tinjau' | 'tolak'`
- `nilai(isian: Isian, b: BerkasModel): Hasil`, berisi `pd12, pd36, skor, jalur, kerugian, macetSerupa, menaikkan, menurunkan`

- [x] Tulis uji terhadap 500 acuan: `|pd12|`, `|pd36|` < 1e-5, jalur sama, kontribusi < 1e-4. Pastikan gagal.
- [x] Tulis uji batas: `tentukanJalur(batasTinjau)` = `setujui`, `tentukanJalur(batasTolak)` = `tinjau`.
- [x] Implementasikan, lalu pastikan lulus.

## Tugas 3: aturan isian
**Berkas:** `src/kalkulator/{kolom,validasi,contoh}.ts`

**Antarmuka:** `bacaAngka(teks: string): number | null`, `periksa(f: Formulir, k: Konstanta): { isian: Isian | null; salah: Pesan; peringatan: Pesan }`

- [x] Uji `bacaAngka`: "12,5" → 12.5; "10.000" → 10000; "1.234,5" → 1234.5; "12.5" → 12.5; "abc" → null.
- [x] Uji FICO 659, penghasilan 0, akun aktif melebihi total, kolom kosong, dan nilai langka.
- [x] Uji ketiga contoh nasabah: masing-masing jatuh di jalur berbeda.

## Tugas 4: halaman kalkulator
**Berkas:** `src/halaman/Kalkulator.tsx`, `src/kalkulator/{FormulirNasabah,PanelHasil}.tsx`

- [x] Formulir tiga kelompok, contoh nasabah, dan pesan di bawah kolom.
- [x] Hasil sesuai spesifikasi, status "belum diperbarui", dan gagal muat dengan tombol coba lagi.

## Tugas 5: landing page
**Berkas:** `src/halaman/Beranda.tsx`, `src/beranda/*.tsx`, `src/gaya/*.css`

- [x] Hero, cara kerja, tiga jalur, kinerja, batasan, dan penutup.
- [x] Shader sutra: berhenti saat tidak terlihat, diam bila animasi dimatikan, dan gradasi bila WebGL tidak ada.

## Tugas 6: pemeriksaan akhir
**Berkas:** `e2e/situs.spec.ts`

- [x] Alur contoh, hitung, ubah, hitung ulang, dan gagal muat.
- [x] Tidak ada geser mendatar pada 375, 768, dan 1440 piksel.
- [x] axe tanpa pelanggaran WCAG 2.1 AA di kedua halaman.
- [x] Tinjau tampilan secara langsung, jalankan pemeriksaan tipe dan build.
