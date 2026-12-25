# Rencana: menilai banyak pengajuan dari CSV

**Tujuan:** halaman `/batch` yang membaca CSV pengajuan baru, memeriksa, menilai, dan mengunduhkan hasilnya, semuanya di browser.

**Spec:** `docs/superpowers/specs/2026-12-24-unggah-csv-design.md` (disetujui 24 Desember 2026). Dikerjakan langsung di sesi ini. Folder ini bukan repo git, jadi tidak ada langkah commit.

**Teknologi:** React 19, Vite 8, Papa Parse 5.7, Web Worker, Vitest, Playwright.

## Batasan umum
- Teks website bahasa Inggris; kode dan komentar bahasa Indonesia.
- Aturan nilai hanya ada di `periksa()`; CSV memakainya dengan pembaca angka lain.
- Tidak ada data nasabah di alamat, jaringan, atau penyimpanan browser.
- Paling banyak 10.000 baris.

## Yang paling rawan
1. `12.345` di file bertitik desimal harus dibaca 12,345, juga saat barisnya dibuka di layar hasil.
2. `10,000` tanpa tanda kutip menggeser semua kolom sesudahnya. Baris yang selnya lebih banyak daripada judul harus ditolak.
3. Nomor baris harus sama dengan Excel meskipun ada baris kosong di tengah.
4. File hasil yang diunggah ulang sudah punya kolom `status` dan kawan-kawan. Kolom lama tidak boleh hilang atau membuat judul ganda.
5. ID yang mirip rumus tidak boleh dijalankan Excel.

## Tugas

### 1. Membaca dan memeriksa file
File: `src/massal/{kolomBerkas,angka,baca,periksaBerkas}.ts`, `src/massal/__tests__/massal.test.ts`; ubah `periksa()` dan `tulis()` supaya menerima pembaca angka.
- `bacaTeks(isi: ArrayBuffer): string`, `bacaTabel(teks): Tabel` (melempar `GalatBerkas` dengan pesan untuk pengguna)
- `tentukanFormat(tabel): 'titik' | 'koma'`, `bacaAngkaBerkas(teks, format): number | null`
- `periksaBerkas(tabel, konstanta): HasilPeriksa` berisi `siap`, `masalah`, `format`, `idGanda`
- Uji: tabel di bagian 5 dan 7 spec, serta kelima hal rawan di atas.

### 2. Menilai dan mengunduh
File: `src/risiko/nilai.ts` (`nilaiRingkas`, tanpa alasan), `src/massal/{pekerja,hitung,unduhan}.ts`
- `nilaiSemua(isian, berkas, saatMaju): { janji, batal }` lewat Web Worker
- `csvHasil`, `csvMasalah`, `csvTemplate(format)`
- Uji: 500 kasus acuan lewat CSV untuk kedua format harus memberi PD dan jalur yang sama.

### 3. Halaman
File: `src/halaman/Massal.tsx`, `src/massal/{Unggah,Periksa,Hasil,Halaman}.tsx`, `src/gaya/massal.css`; `Samping.tsx` dan `PilihCara.tsx` dipakai bersama kalkulator; rute di `main.tsx`.
- Tirai hanya muncul bila landing page terlibat.
- Uji browser: alur lengkap, saringan, urutan, buka baris, tombol Back, unduhan, file bermasalah, privasi, keyboard, dan tiga lebar layar.

### 4. Kecepatan dan penutup
- 10.000 baris: ukur waktunya dan pastikan halaman tetap menanggapi selama menghitung.
- Perbarui README dan spec bila hasil ukurnya berbeda.
