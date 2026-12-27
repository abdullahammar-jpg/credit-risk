# Desain: landing page dan kalkulator risiko kredit

Tanggal: 24 Desember 2026
Status: disetujui dan sudah dibangun pada 24 Desember 2026

Tanda **[usulan]** berarti keputusan yang aku isi sendiri dan boleh diganti.

## 1. Tujuan

Membuat website yang membantu analis bank menilai satu calon nasabah. Analis mengisi data pinjaman, lalu mendapat probabilitas gagal bayar (PD), rekomendasi jalur, perkiraan kerugian, dan alasannya. Landing page memperkenalkan alat ini dan mengantar pengunjung ke kalkulator.

Model berasal dari `credit_risk_bank_v7.ipynb`. Website ini diasumsikan sebagai proyek portofolio, bukan sistem produksi bank. **[usulan]**

### Yang harus tercapai
- Pengunjung paham fungsi alat dari layar pertama dan bisa langsung mencoba kalkulator.
- Hasil kalkulator sama dengan hasil model di Python.
- Setiap hasil punya alasan yang bisa dibaca orang non-teknis.
- Batas kemampuan model terlihat di dekat hasil.

### Di luar cakupan
- Unggah CSV dan dashboard portofolio.
- Login, penyimpanan data nasabah, dan riwayat penilaian.
- Penyesuaian untuk pasar Indonesia (rupiah, SLIK OJK).
- Mode gelap untuk kalkulator, versi bahasa Inggris, dan publikasi ke internet.

### Yang dianggap gagal
- Data kosong diam-diam membuat risiko tampak lebih rendah.
- "Tolak" tampil sebagai keputusan akhir mesin.
- Angka kinerja di landing page tidak berasal dari model yang dipakai kalkulator.

## 2. Temuan yang membentuk desain

Model dilatih ulang sementara di luar folder proyek. Hasilnya cocok dengan notebook: AUC 12 bulan 0,721 (2016) dan 0,715 (2017).

### Batas skor tetap bisa dipakai
Notebook menentukan jalur dari peringkat bulanan, sedangkan kalkulator hanya melihat satu nasabah. Dengan batas tetap dari data 2017, 98,3% pinjaman mendapat jalur yang sama dengan peringkat bulanan. Angka ini diukur dengan model lengkap dan akan dihitung ulang untuk model ringkas.

Batas ini bisa usang. Batas 2016 yang dipakai pada 2017 menghasilkan pembagian 75/11/14, bukan 80/10/10. Karena itu batas perlu ditinjau setiap kali model dilatih ulang.

### Kolom opsional tidak aman
Rancangan awal membolehkan 11 data riwayat kredit dikosongkan. Pengujian pada 2017 menunjukkan akibatnya:

| Perlakuan | Porsi Setujui | "Tolak" yang berubah jadi "Setujui" |
|---|---|---|
| Data lengkap | 80,0% | - |
| Dikosongkan | 90,2% | 48,5% |
| Diisi nilai tengah | 86,4% | 24,5% |

Alternatifnya adalah model yang memang dilatih tanpa kolom tersebut. Perbandingan ini memakai sampel 25% data latih:

| Model | AUC 12 bulan 2017 | Macet: Setujui / Tinjau / Tolak | "Tolak" yang berubah jadi "Setujui" |
|---|---|---|---|
| Lengkap, 58 fitur | 0,714 | 2,9% / 6,8% / 9,7% | - |
| Ringkas, 44 fitur | 0,711 | 2,9% / 6,7% / 9,7% | 5,0% |

**Keputusan [usulan]:** memakai satu model ringkas, dan semua kolom formulir wajib diisi. AUC turun sekitar 0,004, tetapi pemisahan risiko antarjalur hampir sama.

## 3. Pendekatan yang dipertimbangkan

### Cakupan penilaian
- **Satu per satu (dipilih oleh pemilik proyek).** Fokus dan mudah didemokan.
- **Ditambah unggah CSV.** Lebih mirip alat kerja bank, tetapi jauh lebih besar. Bisa ditambahkan nanti dengan perhitungan yang sama.

### Tempat model dijalankan
- **Di browser (dipilih) [usulan].** Model diekspor menjadi file sekitar 1 MB. Data nasabah tidak keluar dari perangkat, tidak perlu server, dan website bisa dipasang sebagai situs statis. Konsekuensinya, perhitungan harus ditulis ulang dalam TypeScript dan dicocokkan dengan Python.
- **Di server Python.** Bisa memakai kode notebook langsung, tetapi perlu server yang terus menyala dan mengirim data nasabah lewat jaringan.

## 4. Landing page

Alamat: `/`

Mengikuti struktur dan rasa ZEN: hero gelap dengan latar sutra bergerak, judul tebal, tombol berbentuk pil, lalu bagian terang dengan kartu besar dan garis kisi tipis. Kode, gambar, dan logo ZEN tidak disalin.

Nama sementara: **Tera**, dari kata "tera" yang berarti menguji ketepatan alat ukur. **[usulan]**

```
+--------------------------------------------------------+
| TERA      Cara kerja  Kinerja  Batasan  [Hitung risiko]|
|                                                        |
|     [ Setujui ]    [ Tinjau ]    [ Tolak ]             |
|       hijau          pasir         pink                |
|                                                        |
|        UKUR RISIKO SEBELUM KREDIT CAIR.                |
|  Perkirakan peluang gagal bayar satu calon nasabah     |
|  dan lihat alasannya.                                  |
|                [ Hitung risiko ]                       |
+--------------------------------------------------------+
| Cara kerja: isi data > hitung risiko > tinjau hasil    |
| Pil berjalan: FICO, DTI, bunga, penghasilan, ...       |
+--------------------------------------------------------+
| Tiga jalur: tiga kartu besar + tingkat macet nyata     |
+--------------------------------------------------------+
| Kinerja: AUC vs sub-grade, prediksi vs kenyataan       |
+--------------------------------------------------------+
| Batasan model                                          |
+--------------------------------------------------------+
| Ajakan mencoba + footer                                |
+--------------------------------------------------------+
```

| Bagian | Isi |
|---|---|
| Hero | Tiga kartu bergambar pola abstrak menggantikan foto ZEN. Tiap kartu mewakili satu jalur. |
| Cara kerja | Tiga langkah, ditambah pil berjalan berisi faktor yang dinilai model. |
| Tiga jalur | Arti tiap jalur dan tingkat macet 12 bulan pada data uji 2017. |
| Kinerja | AUC model dibanding sub-grade, dan grafik prediksi dibanding kenyataan per kelompok risiko. Keunggulan yang kecil ditulis apa adanya. |
| Batasan | Data pinjaman AS, PD cenderung terlalu rendah pada risiko tinggi, dan dampak yang tidak merata pada peminjam berpenghasilan rendah. |
| Penutup | Tombol ke kalkulator. Formulir kontak ZEN tidak dipakai. |

Semua angka dibaca dari file metrik hasil ekspor model, bukan diketik di halaman.

## 5. Kalkulator

Alamat: `/kalkulator`. Latar terang dan tenang tanpa animasi latar, supaya formulir mudah dibaca.

Di layar lebar, formulir berada di kiri dan hasil di kanan. Di ponsel, hasil muncul di bawah formulir dan layar bergeser ke hasil setelah tombol ditekan.

### Formulir
Tersedia tiga tombol contoh nasabah fiktif. Jalur setiap contoh dihitung oleh model, bukan ditulis tetap.

| Kelompok | Kolom |
|---|---|
| Pinjaman | Jumlah ($1.000-40.000), sub-grade (A1-G5), bunga per tahun, tujuan |
| Peminjam | Penghasilan per tahun, lama kerja, kepemilikan rumah, status verifikasi penghasilan, DTI |
| Riwayat kredit | Skor FICO, tunggakan 2 tahun terakhir, pengajuan kredit 6 bulan terakhir, akun aktif, total akun, catatan publik negatif, saldo kartu, pemakaian limit (%), lama riwayat kredit (tahun) |

Aturan isian:
- DTI adalah cicilan utang bulanan dibagi penghasilan bulanan, tanpa KPR dan tanpa pinjaman yang sedang diajukan. Definisi ini tampil di formulir.
- Tenor selalu 36 bulan dan ditampilkan sebagai keterangan.
- Memilih sub-grade mengisi bunga dengan nilai tengah 2017. Bunga tetap bisa diubah.
- Lama kerja punya pilihan "Tidak diketahui", karena model dilatih dengan kategori tersebut.
- FICO di bawah 660 tidak dihitung, karena model tidak pernah melihat data seperti itu. Pesan menjelaskan alasannya.
- Nilai yang mustahil ditolak, misalnya penghasilan 0 atau akun aktif melebihi total akun.
- Nilai yang mungkin tetapi langka (di luar persentil 1-99) tetap dihitung dengan peringatan.
- Pesan kesalahan muncul di bawah kolomnya. Isian tidak pernah terhapus karena kesalahan.
- Cicilan bulanan dan rasio lain dihitung otomatis.

### Hasil
```
+----------------------------------------------+
| REKOMENDASI: TINJAU                          |
| Perlu diperiksa analis sebelum diputuskan.   |
| [Setujui]-----|--x--|------[Tolak]           |
+----------------------------------------------+
| PD 12 bulan  5,8%   | PD 36 bulan  21%       |
| Pada data uji, 6,8% pinjaman dengan          |
| PD serupa benar-benar macet.                 |
+----------------------------------------------+
| Perkiraan kerugian 36 bulan: $1.120          |
| Kerugian nyata pernah 35% lebih tinggi       |
+----------------------------------------------+
| Menaikkan risiko        Menurunkan risiko    |
| Bunga dan sub-grade     Penghasilan          |
| Pengajuan kredit baru   Lama riwayat kredit  |
+----------------------------------------------+
```
Angka di atas hanya contoh tampilan.

- **Jalur:** dihitung dari skor kebijakan "Seimbang" di notebook, yang menggabungkan risiko, eksposur, dan untung harapan. Hasil menjelaskan bahwa jalur tidak hanya ditentukan oleh PD.
- **Tolak:** selalu disertai kalimat bahwa ini rekomendasi, dan keputusan akhir ada pada analis.
- **Kenyataan pembanding:** tingkat macet 12 bulan pada kelompok sepersepuluh data uji 2017 dengan PD serupa. Untuk PD 36 bulan, tampil keterangan bahwa kenyataannya belum teramati pada 2017.
- **Alasan:** maksimal tiga faktor yang menaikkan dan tiga yang menurunkan risiko, dibanding rata-rata. Fitur turunan digabung ke faktor yang dikenal analis. Ada keterangan bahwa faktor ini bukan sebab-akibat.
- **Yang perlu dicek ("What to check next"):** hanya untuk Review dan Decline, maksimal tiga saran dari faktor yang menaikkan risiko setidaknya "moderate". Aturannya ditulis sendiri di `src/risiko/saran.ts`, bukan keluaran model. Saran mengecilkan pinjaman tidak dipakai: di data uji putusannya bisa membaik, tetapi peluang gagal bayarnya hampir tidak turun.
- **Perubahan isian:** hasil lama ditandai "belum diperbarui" sampai dihitung ulang.

## 6. Warna dan gaya

"Mocha green" ditafsirkan sebagai hijau zaitun kecokelatan. **[usulan]**

| Nama | Kode | Dipakai untuk |
|---|---|---|
| Malam | `#14160F` | Latar hero |
| Tinta | `#1E2117` | Teks utama |
| Pasir terang | `#F7F1E6` | Latar halaman |
| Pasir | `#E9DCC6` | Kartu, jalur Tinjau |
| Hijau mocha | `#6F7A4F` | Bidang dan ilustrasi |
| Hijau muda | `#A9B384` | Aksen di latar gelap, jalur Setujui |
| Hijau tua | `#4A5333` | Teks hijau, tombol di kalkulator |
| Pink semangka | `#F4607A` | Tombol utama landing page, jalur Tolak |
| Pink tua | `#B3263F` | Teks pink dan pesan kesalahan |

- Teks di atas pink semangka memakai tinta (kontras 5,3), karena putih hanya 3,1.
- Pink semangka tidak dipakai sebagai teks di latar pasir (kontras 2,8). Gunakan pink tua (5,7).
- Di kalkulator, pink hanya berarti risiko atau kesalahan. Tombol hitung berwarna hijau tua.
- Jalur selalu dibedakan dengan nama dan ikon, tidak hanya warna.
- Huruf: Outfit, seperti referensi. Angka dalam tabel dan hasil dibuat sejajar. **[usulan]**

Animasi latar berhenti saat tidak terlihat. Pengguna yang mematikan animasi di perangkatnya mendapat gambar diam. Bila WebGL tidak tersedia, latar memakai gradasi biasa.

## 7. Cara kerja teknis

**Teknologi [usulan]:** Vite, React, TypeScript, dan pustaka Motion yang sudah terpasang di folder proyek. Shader ditulis sendiri dengan WebGL.

| Bagian | Tugas |
|---|---|
| `model/` | Skrip Python untuk melatih model ringkas dan mengekspor file yang dibutuhkan |
| `public/model/` | Model, konstanta, batas jalur, metrik, dan tabel pembanding |
| `src/risiko/` | Perhitungan murni: fitur, model, PD, ekonomi, jalur, dan alasan. Tidak bergantung pada tampilan |
| `src/halaman/` | Landing page dan kalkulator |

### Pelatihan dan ekspor
- Data dibaca dari folder `data/` di proyek. Notebook dan data asli tidak diubah.
- Pengaturan XGBoost, target, dan pembagian interval sama dengan notebook, dengan cutoff 1 Januari 2017.
- Fitur yang dibuang: `mort_acc`, `acc_open_past_24mths`, `bc_util`, `percent_bc_gt_75`, `avg_cur_bal`, `tot_hi_cred_lim`, `total_bc_limit`, `mo_sin_old_rev_tl_op`, `mo_sin_rcnt_tl`, `mths_since_recent_inq`, `num_actv_rev_tl`, dan turunannya: `porsi_akun_baru`, `pinjaman_per_limit`, `pinjaman_per_limit_kartu`.
- `initial_list_status` juga dibuang karena merupakan penandaan internal Lending Club yang tidak diketahui analis. **[usulan, belum diuji]**
- Model dilatih pada data latih penuh. Syarat lulus: AUC 12 bulan pada 2017 minimal 0,709 dan lebih tinggi daripada sub-grade (0,705). Jika tidak lulus, pekerjaan berhenti dan hasilnya dilaporkan.
- Batas jalur adalah persentil ke-80 dan ke-90 skor Seimbang pada data 2017. Skor sampai batas pertama berarti Setujui, sampai batas kedua Tinjau, dan di atasnya Tolak.

### Perhitungan
- PD 12 bulan memakai dua interval pertama. PD 36 bulan memakai ketujuh interval.
- Rumus untung harapan dan paparan mengikuti fungsi `ekonomi` di notebook, termasuk asumsi biaya 4% per tahun.
- Perkiraan kerugian = paparan x jumlah pinjaman x LGD 89,2%.
- `bunga_relatif` memakai rata-rata bunga Oktober-Desember 2017 sebagai pembanding tetap, yaitu 11,74% pada data yang tersedia.
- Alasan dihitung dengan TreeSHAP pada dua interval pertama, lalu dirata-ratakan.

### Bila terjadi kesalahan
Jika file model gagal dimuat, kalkulator menampilkan pesan dan tombol coba lagi. Isian tetap ada, dan tidak ada angka perkiraan pengganti.

## 8. Pengujian

- **Kesesuaian dengan Python:** 500 pinjaman data uji dihitung di kedua sisi. Selisih PD maksimal 0,00001, jalur harus sama, dan kontribusi faktor harus cocok.
- **Perhitungan:** batas jalur, nilai ekstrem, dan aturan isian.
- **Alur pengguna:** pilih contoh, hitung, ubah isian, hitung ulang, dan gagal memuat model.
- **Tampilan:** lebar 375, 768, dan 1440 piksel.
- **Aksesibilitas:** WCAG 2.1 AA, bisa dipakai penuh dengan keyboard, dan animasi dapat dimatikan.

Selesai berarti semua pengujian lulus dan website berjalan di komputer lokal.

## 9. Diserahkan kepada pembangun

Bentuk detail shader dan pola kartu, susunan komponen, isi tiga contoh nasabah, dan penyuntingan akhir kalimat selama maknanya tidak berubah.

## Perubahan setelah selesai dibangun (24 Desember 2026)

Atas permintaan pengguna:

- Semua teks website memakai bahasa Inggris, dengan angka gaya Amerika (10,000 dan 12.5). Alamat kalkulator menjadi `/calculator`; `/kalkulator` tetap dialihkan ke sana.
- Bagian performa didesain ulang: grafik gagal bayar yang tercegah yang bisa digeser, perbandingan AUC dengan sub-grade, serta batang prediksi dan kenyataan per kelompok.
- Tiap bagian landing page menempel lalu ditutup bilah horizontal saat digulir, mengikuti referensi. Pengunjung yang meminta gerak minimal melihat halaman biasa.
- Kalkulator menjadi pengisian bertahap: enam langkah (Loan, Rate, Income, Job and home, Credit history, Cards and records) lalu layar hasil. Semua 18 kolom tetap wajib. Langkah tercatat di alamat (`?step=3`) supaya tombol Back browser mundur satu langkah; data nasabah tidak pernah masuk ke alamat.
- Perpindahan antara landing page dan kalkulator memakai tirai sutra (`src/umum/tirai.ts`), sekitar 2 detik, dengan arah terbalik saat kembali. Tanpa tirai bila perangkat meminta gerak minimal. Tombol "Turn off motion" di hero dihapus atas permintaan; pengaturan gerak minimal di perangkat tetap dihormati.
- Layar hasil dibuka dengan panggung gelap: sutra WebGL sewarna putusan, nama putusan besar, dan piringan ala muka jam yang jarumnya menunjuk posisi nasabah di antara Approve, Review, dan Decline. Posisi itu dari skor rekomendasi, bukan peluang gagal bayar. Alasan digambar pada satu sumbu: penurun risiko ke kiri, penaik ke kanan, dengan skala yang sama.
