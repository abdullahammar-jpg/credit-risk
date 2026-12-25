# Tera: kalkulator risiko kredit

Landing page, kalkulator untuk satu calon nasabah (`/calculator`), dan penilaian banyak pengajuan dari CSV (`/batch`). Semuanya dihitung di browser. Model berasal dari `credit_risk_bank_v7.ipynb`.

```
npm install
npm run dev      # buka alamat yang ditampilkan
npm test         # uji perhitungan, termasuk kecocokan dengan Python
npm run build && npm run e2e   # uji di browser (Microsoft Edge)
npm run model    # ekspor ulang model; tambahkan -- --latih-ulang untuk melatih dari awal
```

Pelatihan membaca `data/lc_sampai_2015.parquet` dan `data/lc_2016_2017.parquet`, dan butuh pandas, pyarrow, scipy, scikit-learn, dan xgboost.

Saat dipasang sebagai situs statis, arahkan alamat yang tidak ditemukan ke `index.html` supaya `/calculator` dan `/batch` bisa dibuka langsung.
