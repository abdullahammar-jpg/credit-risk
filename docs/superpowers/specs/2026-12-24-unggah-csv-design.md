# Desain: menilai banyak pengajuan dari CSV

Status: **disetujui dan selesai dibangun** (24 Desember 2026).

## 1. Tujuan

Analis bank punya daftar pengajuan baru dan ingin tahu mana yang bisa lanjut, mana yang perlu diperiksa, dan mana yang sebaiknya ditolak, tanpa mengetiknya satu per satu.

**Berhasil bila:** analis mengunggah satu file, melihat baris mana yang bermasalah beserta alasannya, membuka pengajuan yang paling berisiko, lalu mengunduh hasilnya.

**Gagal bila:** angka di file salah terbaca tanpa ada yang sadar. Hasil yang salah tapi tampak meyakinkan lebih buruk daripada file yang ditolak.

### Yang tidak termasuk
- Pinjaman yang sudah berjalan. Model hanya membaca data saat pengajuan.
- Grafik portofolio, pencocokan nama kolom otomatis, file `.xlsx`, dan riwayat unggahan.
- Mengubah data di website. Perbaikan dilakukan di file, lalu diunggah ulang.

## 2. Cara membangunnya

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Di browser, di latar belakang (Web Worker). Dipilih** | Data tidak keluar dari perangkat, tanpa server, halaman tetap responsif | Dibatasi kemampuan laptop pengguna |
| B. Di server | Sanggup file sangat besar | Butuh server, dan data nasabah harus dikirim |
| C. Di browser, langsung di halaman | Paling sederhana | Halaman macet beberapa detik saat menghitung |

Pilihan A sesuai arahan pengguna: diproses di browser, tanpa server. Memakai Web Worker adalah keputusanku.

**Hasil ukur di laptop ini (24 Desember 2026, Edge):** 1.000 baris butuh sekitar 2,6 detik, dan sekitar 2,1 detik di antaranya untuk menghitung alasan. Karena itu:
- Penilaian massal tidak menghitung alasan. Alasan dihitung saat satu baris dibuka.
- Batasnya **10.000 baris** per file, diperkirakan selesai sekitar 5 detik. Hasil ukur setelah dibangun: membaca dan memeriksa 0,4 detik, menilai 2,7 detik, dan halaman tetap 60 fps selama menilai.

## 3. Alur pengguna

Halaman baru `/batch`, memakai panel gelap di kiri seperti kalkulator dengan tiga langkah: **Upload, Check, Results**.

**Pintu masuk:** di bagian atas langkah pertama kalkulator dan di halaman Upload ada pilihan **One applicant | Upload a CSV**. Landing page tidak berubah.

### Upload
```
 Assess many applicants
 [ One applicant | Upload a CSV ]

 +--------------------------------------------+
 |        Drop your CSV here                  |
 |        [ Choose a file ]                   |
 |        Up to 10,000 applicants             |
 +--------------------------------------------+
 Download the template:  Standard  |  Indonesian Excel
 Try it with three fictional applicants
```
- Ada dua template karena Excel berpengaturan Indonesia menumpuk CSV berpemisah koma ke dalam satu kolom. Versi Indonesia memakai titik koma dan koma desimal.
- Kedua template berisi Nadia, Bimo, dan Raka sebagai contoh yang tinggal ditimpa. "Try it" memakai isi yang sama.

### Check
```
 480 ready, 20 need fixing
 Numbers in this file are read like 1,234.56

 Row   ID       Problem
 14    A-1013   FICO score: Scores below 660 can't be assessed...
 37    A-1036   Annual income: Fill in this field.

 [ Download the problem rows ]      [ Assess 480 applicants ]
```
- Nomor baris mengikuti nomor baris di Excel, jadi baris judul adalah baris 1.
- Satu baris bisa punya beberapa masalah, dan semuanya ditampilkan.
- Kalau semua baris siap, langkah ini tetap muncul supaya cara baca angkanya sempat diperiksa.
- Kalau tidak ada baris yang siap, tombol penilaian tidak ditampilkan.

### Results
```
 Approve 384        Review 48        Decline 48
 $4.6M requested    $0.7M            $0.8M
 $92K expected loss $61K             $190K

 ID      Recommendation  12-month chance  Expected loss  Loan amount
 A-1093  Decline         18.2%            $5,910         $20,000
 ...                                            1-50 of 480   < >
 [ Download results ]
```
(Angka di atas hanya ilustrasi.)
- Mengetuk satu jalur menyaring tabel ke jalur itu.
- Urutan awal memakai **skor rekomendasi**, dari yang terburuk. Kalau memakai peluang gagal bayar, jalur bisa tercampur, karena rekomendasi juga menimbang bunga dan sisa pinjaman. Kolom lain bisa dipakai mengurutkan lewat judulnya.
- Tabel menampilkan 50 baris per halaman.
- Catatan cadangan kerugian yang sudah ada di layar hasil (kerugian nyata pinjaman 2015 lebih tinggi daripada perkiraan) ikut ditampilkan di dekat total.

### Membuka satu pengajuan
Layar hasil yang sudah ada dipakai kembali, dengan ID pengajuan sebagai penanda. Tombolnya menjadi **Back to list**, dan Edit tidak ditampilkan. Kembali ke daftar mempertahankan saringan, urutan, dan halaman tabel.

Alamat hanya memuat langkah dan nomor baris, tidak pernah ID atau data nasabah. Isi file hilang saat halaman di-refresh, dan ini ditulis di halaman Upload.

## 4. Isi file

Semua kolom wajib kecuali `applicant_id`. Urutan kolom bebas, dan huruf besar atau kecil tidak berpengaruh.

| Kolom di file | Kolom model | Isi |
|---|---|---|
| `applicant_id` | - | Teks bebas. Kalau kosong, dipakai "Row 14" |
| `loan_amount` | `loan_amnt` | 1,000 sampai 40,000 |
| `purpose` | `purpose` | Seperti pilihan di kalkulator |
| `sub_grade` | `sub_grade` | A1 sampai G5 |
| `interest_rate` | `int_rate` | 5 sampai 31 (persen) |
| `annual_income` | `annual_inc` | Lebih dari 0 |
| `dti` | `dti` | 0 sampai 100 (persen) |
| `income_verification` | `verification_status` | Seperti pilihan di kalkulator |
| `years_in_job` | `lama_kerja` | 0 sampai 10, `10+`, atau `unknown` |
| `home_ownership` | `home_ownership` | Seperti pilihan di kalkulator |
| `fico_score` | `fico_range_low` | 660 sampai 850 |
| `credit_history_years` | `umur_kredit` | 0 sampai 80 |
| `open_accounts` | `open_acc` | 0 sampai 100 |
| `total_accounts` | `total_acc` | 1 sampai 200 |
| `card_balance` | `revol_bal` | 0 atau lebih |
| `credit_limit_used` | `revol_util` | 0 sampai 200 (persen) |
| `inquiries_6m` | `inq_last_6mths` | 0 sampai 30 |
| `late_payments_2y` | `delinq_2yrs` | 0 sampai 50 |
| `public_records` | `pub_rec` | 0 sampai 100 |

- Kolom pilihan menerima teks di layar ("Debt consolidation") maupun kode data ("debt_consolidation").
- Batas nilai dan pesan kesalahan memakai aturan kalkulator yang sama, dari satu sumber kode, supaya keduanya tidak pernah berbeda.
- Bunga tidak diisi otomatis dari sub-grade. Bunga kosong dianggap bermasalah.
- Nilai yang jarang ada di data tetap dinilai dan diberi catatan, seperti di kalkulator.

## 5. Membaca angka dengan aman

Pembaca angka di kalkulator **tidak boleh dipakai langsung**. Di sana `12.345` dibaca 12345, karena orang mengetik ribuan. Di file, nilai itu hampir pasti 12,345.

Cara baca ditentukan **sekali untuk seluruh file**:
1. Cari angka yang hanya masuk akal dengan satu cara, misalnya `13.59` atau `1.234,5`. Cara itu dipakai untuk semua baris.
2. Kalau ada bukti untuk kedua cara, file ditolak dengan contoh dua sel yang bertentangan.
3. Kalau tidak ada bukti, pemisah kolom yang menentukan: titik koma berarti koma desimal, koma berarti titik desimal.

Cara baca yang dipakai selalu ditampilkan di langkah Check. Tanda `$`, `%`, dan spasi diabaikan.

## 6. Hasil unduhan

Semua baris dan kolom asli tetap ada dengan urutan yang sama, termasuk baris yang dilewati. Bila file sudah punya kolom bernama sama, misalnya karena hasil lama diunggah ulang, kolom baru diberi akhiran `_2`. Kolom tambahannya: `status` (Assessed atau Skipped), `recommendation`, `default_chance_12m`, `default_chance_36m`, `expected_loss`, `monthly_payment`, dan `notes` (alasan dilewati atau catatan nilai jarang).

- Pemisah dan tanda desimal mengikuti file asal, supaya langsung terbuka benar di Excel yang sama.
- Peluang ditulis dalam persen, dan nama kolomnya sama dengan daftar di atas.
- Teks yang diawali `=`, `+`, `-`, atau `@` diberi tanda kutip tunggal di depan, supaya Excel tidak menjalankannya sebagai rumus.

## 7. Bila terjadi kesalahan

| Keadaan | Yang terjadi |
|---|---|
| Ada kolom wajib yang hilang | File ditolak, nama kolom yang hilang disebutkan |
| Nama kolom ganda | File ditolak, nama kolomnya disebutkan |
| File kosong atau hanya berisi judul | "This file has no applicants." |
| Lebih dari 10.000 baris | File ditolak, jumlah barisnya disebutkan |
| File `.xlsx` | Diminta menyimpannya sebagai CSV dari Excel |
| Baris punya sel lebih banyak daripada judul | Baris dilewati, karena biasanya koma di dalam angka menggeser kolom |
| Tanda kutip tidak ditutup | File ditolak, nomor barisnya disebutkan |
| Lebih dari 25 MB | File ditolak |
| ID ganda | Tetap dinilai, dengan peringatan di langkah Check |
| Model gagal dimuat | Pesan dan tombol Try again; file yang sudah dibaca tetap ada |

File berkode UTF-8 (dengan atau tanpa BOM) dan Windows-1252 diterima. Baris yang seluruhnya kosong diabaikan.

## 8. Pengujian

- **Kesesuaian:** 500 kasus acuan Python ditulis menjadi CSV, dibaca kembali, lalu harus memberi PD dan jalur yang sama dengan kalkulator. Dilakukan untuk kedua format angka.
- **Pembacaan angka:** `12.345`, `1.234,5`, `13,59`, file campuran, dan file tanpa bukti.
- **File bermasalah:** setiap baris pada tabel di bagian 7.
- **Unduhan:** jumlah dan urutan baris tetap, hasilnya bisa dibaca kembali, dan teks mirip rumus sudah aman.
- **Kecepatan:** 10.000 baris selesai, dan halaman tetap bisa diklik selama menghitung.
- **Privasi:** tidak ada permintaan jaringan selain file website sendiri, dan tidak ada yang disimpan di browser.
- **Tampilan dan aksesibilitas:** 375, 768, dan 1440 piksel, WCAG 2.1 AA, serta bisa dipakai penuh dengan keyboard. Uji yang sudah ada tetap lulus.

## 9. Diserahkan kepada pembangun

Susunan komponen, tata letak rinci, tampilan tabel di ponsel, dan penyuntingan akhir kalimat selama maknanya tidak berubah. Untuk membaca CSV, pustaka yang sudah matang lebih disarankan daripada menulis pembaca sendiri.

## 10. Keputusan yang kuambil sendiri

Belum pernah dibahas, jadi perlu dilihat saat menyetujui:
1. Batas 10.000 baris.
2. Data tidak bisa diedit di website; perbaikan dilakukan di file.
3. Urutan awal memakai skor rekomendasi, bukan peluang gagal bayar.
4. Alasan per nasabah tidak ikut dalam file unduhan, hanya terlihat saat barisnya dibuka.
5. Ada dua versi template, Standard dan Indonesian Excel.
