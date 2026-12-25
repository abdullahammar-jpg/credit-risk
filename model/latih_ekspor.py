"""Latih model ringkas dan ekspor berkas untuk kalkulator.

Rumus, target, dan pengaturan mengikuti credit_risk_bank_v7.ipynb.
Jalankan dari folder proyek:  python model/latih_ekspor.py [--latih-ulang]
Model tersimpan di model/keluaran/, sehingga ekspor ulang tidak perlu melatih lagi.
"""
import json
import sys
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import xgboost as xgb
from scipy.special import expit, logit
from sklearn.metrics import roc_auc_score

warnings.filterwarnings("ignore")
AKAR = Path(__file__).resolve().parent.parent
DATA, KELUARAN = AKAR / "data", AKAR / "model" / "keluaran"
PUBLIK, UJI = AKAR / "public" / "model", AKAR / "src" / "risiko" / "__tests__"

SEED, T = 42, 2017
J, W, BIAYA = 7, 6, 0.04
AUC_MINIMAL = 0.709
# Rasio rugi nyata terhadap Expected Loss 2015, dari notebook bagian 11.
RASIO_RUGI_TERBURUK = 1.35
P_FINAL = dict(n_estimators=500, learning_rate=0.0108, max_depth=4, min_child_weight=30, subsample=0.6033900483949373,
               colsample_bytree=0.4373899486545515, reg_lambda=10, reg_alpha=1.410654886286442, gamma=0.4747640015029554)

RUMAH = ["MORTGAGE", "RENT", "OWN"]
TUJUAN = ["debt_consolidation", "credit_card", "home_improvement", "other", "major_purchase", "small_business", "medical", "car",
          "moving", "vacation", "house", "wedding"]
VERIFIKASI = ["Source Verified", "Not Verified", "Verified"]
FITUR = (["loan_amnt", "annual_inc", "pinjaman_per_gaji", "dti", "fico_range_low", "delinq_2yrs", "lama_kerja", "kerja_kosong"]
         + [f"home_ownership={v}" for v in RUMAH] + [f"purpose={v}" for v in TUJUAN] + [f"verification_status={v}" for v in VERIFIKASI]
         + ["inq_last_6mths", "open_acc", "total_acc", "pub_rec", "revol_bal", "revol_util", "umur_kredit", "porsi_akun_aktif", "utang_kartu_per_gaji"]
         + ["int_rate", "sub_grade_num", "installment", "cicilan_per_gaji", "dti_total", "sisa_gaji", "bunga_relatif"])
KOLOM = ["loan_amnt", "int_rate", "installment", "sub_grade", "emp_length", "home_ownership", "annual_inc", "verification_status", "issue_d",
         "loan_status", "purpose", "dti", "delinq_2yrs", "earliest_cr_line", "fico_range_low", "inq_last_6mths", "open_acc", "pub_rec",
         "revol_bal", "revol_util", "total_acc", "total_pymnt", "total_rec_prncp", "recoveries", "collection_recovery_fee", "last_pymnt_d"]
SUB_GRADE = {h + str(a): i * 5 + a for i, h in enumerate("ABCDEFG") for a in range(1, 6)}

batas = lambda tahun: tahun * 12 + 1
tanggal = lambda s: pd.to_datetime(s, format="%b-%Y")
bunga_bln = lambda V: (V["int_rate"] / 1200).to_numpy(float)
angsuran = lambda r: r / (1 - (1 + r) ** -36)
sisa_pokok = lambda m, r, c: np.clip((1 + r) ** m - c * ((1 + r) ** m - 1) / r, 0, None)
pd_kum = lambda H, n=J: 1 - np.prod(1 - H[:, :n], axis=1)


def tambah_fitur(df):
    gaji = df["annual_inc"].clip(lower=1)
    df["kerja_kosong"] = df["lama_kerja"].isna().astype(int)
    df["porsi_akun_aktif"] = df["open_acc"] / df["total_acc"].clip(lower=1)
    df["pinjaman_per_gaji"] = (df["loan_amnt"] / gaji).clip(upper=2)
    df["utang_kartu_per_gaji"] = df["revol_bal"] / gaji
    df["sub_grade_num"] = df["sub_grade"].map(SUB_GRADE).astype(float)
    df["cicilan_per_gaji"] = df["installment"] * 12 / gaji
    df["dti_total"] = df["dti"] + 100 * df["cicilan_per_gaji"]
    df["sisa_gaji"] = gaji * (1 - df["dti"] / 100) / 12 - df["installment"]
    for kolom, nilai in [("home_ownership", RUMAH), ("purpose", TUJUAN), ("verification_status", VERIFIKASI)]:
        for v in nilai:
            df[f"{kolom}={v}"] = (df[kolom] == v).astype("int8")
    return df


def muat():
    lama = pd.read_parquet(DATA / "lc_sampai_2015.parquet", columns=KOLOM)
    baru = pd.read_parquet(DATA / "lc_2016_2017.parquet", columns=KOLOM)
    df = pd.concat([lama, baru], ignore_index=True)
    tgl = tanggal(df["issue_d"])
    akhir = tanggal(df["last_pymnt_d"]).fillna(tgl)
    df["tahun"], df["bulan"] = tgl.dt.year, tgl.dt.year * 12 + tgl.dt.month
    df["bulan_bayar_akhir"] = (akhir.dt.year - tgl.dt.year) * 12 + akhir.dt.month - tgl.dt.month
    df["gagal"] = df["loan_status"].isin(["Charged Off", "Default", "Late (31-120 days)"]).astype(int)
    df["bulan_macet"] = np.where(df["gagal"] == 1, (df["bulan_bayar_akhir"] + 3).clip(upper=41), 999)
    df["macet_12"] = (df["bulan_macet"] <= 12).astype(int)
    df["profit"] = df["total_pymnt"] - df["collection_recovery_fee"] - df["loan_amnt"]
    kerja = df["emp_length"].astype("string")
    df["lama_kerja"] = pd.to_numeric(kerja.str.extract(r"(\d+)")[0], errors="coerce").astype(float)
    df.loc[kerja.str.contains("<", na=False), "lama_kerja"] = 0.0
    df["umur_kredit"] = (tgl - tanggal(df["earliest_cr_line"])).dt.days / 365.25
    a = df.groupby("bulan")["int_rate"].agg(["sum", "count"]).shift(1).rolling(3, min_periods=1).sum()
    df["bunga_relatif"] = df["int_rate"] - df["bulan"].map(a["sum"] / a["count"]).fillna(df["int_rate"])
    df = tambah_fitur(df)
    besar = [f for f in FITUR if df[f].dtype == "float64"]
    df[besar] = df[besar].astype("float32")
    return df.drop(columns=["emp_length", "earliest_cr_line", "last_pymnt_d", "issue_d"])


def data_latih(df):
    b = df[df["bulan"] < batas(T)]
    umur, macet = (batas(T) - b["bulan"]).to_numpy(), b["bulan_macet"].to_numpy()
    i, k_, t = [], [], []
    for k in range(J):
        m = (umur >= W * (k + 1)) & (macet > W * k)
        i.append(np.where(m)[0]); k_.append(np.full(m.sum(), k, "float32")); t.append(macet[m] <= W * (k + 1))
    i = np.concatenate(i)
    X = np.empty((len(i), len(FITUR) + 1), "float32")
    for j, f in enumerate(FITUR):
        X[:, j] = b[f].to_numpy("float32")[i]
    X[:, -1] = np.concatenate(k_)
    return X, np.concatenate(t).astype(int)


def matriks(V, k):
    return np.c_[V[FITUR].to_numpy("float32"), np.full(len(V), k, "float32")]


def hazard(model, V):
    return np.column_stack([model.predict_proba(matriks(V, k))[:, 1] for k in range(J)])


def hitung_faktor(df):
    lns = df[(df["bulan"] <= batas(T) - 36) & (df["gagal"] == 0)]
    rl = bunga_bln(lns)
    return float(lns["profit"].sum() / ((angsuran(rl) * 36 - 1) * lns["loan_amnt"]).sum())


def ekonomi(V, H, faktor):
    r = bunga_bln(V); c = angsuran(r)
    S = np.cumprod(1 - H, axis=1)
    SY = np.cumsum(np.column_stack([sisa_pokok(k, r, c) for k in range(36)]), axis=1) / 12
    P = np.column_stack([H[:, :1], S[:, :-1] * H[:, 1:]])
    E = (1 - P.sum(axis=1)) * (faktor * (c * 36 - 1) - BIAYA * SY[:, -1] * 0.82)
    paparan = np.zeros(len(V))
    for k in range(J):
        m = min(W * k, 36)
        E += P[:, k] * (c * m - 1 - BIAYA * (SY[:, m - 1] if m else 0))
        paparan += P[:, k] * sisa_pokok(m, r, c)
    return E, paparan


def kurva_tangkapan(urutan, y):
    """Porsi pinjaman macet yang tertahan bila h% pinjaman paling berisiko ditahan, untuk h = 0..100.

    Nilai yang sama diinterpolasi, sehingga sub-grade (hanya 35 nilai) dibandingkan secara adil.
    """
    g = pd.DataFrame({"u": urutan, "y": y}).groupby("u")["y"].agg(["size", "sum"]).sort_index(ascending=False)
    n, macet = np.r_[0, g["size"].cumsum()] / len(y), np.r_[0, g["sum"].cumsum()] / y.sum()
    h = np.linspace(0, 1, 101)
    return np.interp(h, n, macet)


def ringkas_model(model):
    mentah = json.loads(model.get_booster().save_raw("json"))["learner"]
    dasar = float(str(mentah["learner_model_param"]["base_score"]).strip("[]"))
    pohon = [{"kiri": p["left_children"], "kanan": p["right_children"], "fitur": p["split_indices"], "nilai": p["split_conditions"],
              "kosongKiri": p["default_left"], "bobot": p["sum_hessian"]} for p in mentah["gradient_booster"]["model"]["trees"]]
    return {"fitur": FITUR + ["interval"], "marginDasar": float(logit(dasar)), "pohon": pohon}


def tulis(jalur, isi, **k):
    jalur.parent.mkdir(parents=True, exist_ok=True)
    jalur.write_text(json.dumps(isi, ensure_ascii=False, allow_nan=False, **k), encoding="utf-8")
    print("tulis", jalur.relative_to(AKAR), f"{jalur.stat().st_size / 1e3:.0f} KB", flush=True)


def main():
    df = muat()
    print("data siap", df.shape, flush=True)
    berkas = KELUARAN / "model_ringkas.json"
    model = xgb.XGBClassifier(**P_FINAL, n_jobs=10, random_state=SEED)
    if berkas.exists() and "--latih-ulang" not in sys.argv:
        model.load_model(berkas)
    else:
        X, t = data_latih(df)
        print("latih", X.shape, flush=True)
        model.fit(X, t); del X
        KELUARAN.mkdir(parents=True, exist_ok=True)
        model.save_model(berkas)

    V = df[df["tahun"] == T].copy()
    y = V["macet_12"].to_numpy()
    H = hazard(model, V)
    faktor = hitung_faktor(df)
    E, paparan = ekonomi(V, H, faktor)
    pd12, pd36, skor = pd_kum(H, 2), pd_kum(H), paparan - E
    auc, auc_sub = roc_auc_score(y, pd12), roc_auc_score(y, V["sub_grade_num"])
    print(f"AUC ringkas {auc:.4f} | sub-grade {auc_sub:.4f}", flush=True)
    if auc < AUC_MINIMAL or auc <= auc_sub:
        sys.exit("BERHENTI: model ringkas tidak memenuhi syarat AUC di dokumen desain.")

    b1, b2 = (float(x) for x in np.quantile(skor, [0.8, 0.9]))
    jalur = np.digitize(skor, [b1, b2], right=True)
    pr = pd.Series(skor).groupby(V["bulan"].to_numpy()).rank(pct=True, method="first")
    sama = float((np.select([pr <= 0.8, pr <= 0.9], [0, 1], 2) == jalur).mean())
    rng = np.random.default_rng(SEED)
    beda = []
    for _ in range(200):
        i = rng.integers(0, len(y), len(y))
        beda.append(roc_auc_score(y[i], pd12[i]) - roc_auc_score(y[i], V["sub_grade_num"].to_numpy()[i]))
    tangkap = kurva_tangkapan(skor, y)
    tangkap_sub = kurva_tangkapan(V["sub_grade_num"].to_numpy(), y)
    tangkap_pd = kurva_tangkapan(pd12, y)
    print("tertangkap pada 5/10/20/30/50%: skor", tangkap[[5, 10, 20, 30, 50]].round(3), "| PD", tangkap_pd[[5, 10, 20, 30, 50]].round(3),
          "| sub-grade", tangkap_sub[[5, 10, 20, 30, 50]].round(3), flush=True)
    desil = pd.qcut(pd12, 10, labels=False)
    kuartil = pd.qcut(V["annual_inc"], 4, labels=False).to_numpy()
    tertahan = lambda q: float((jalur[(kuartil == q) & (y == 0)] > 0).mean())
    macet_kuartil = lambda q: float(y[kuartil == q].mean())

    co = df[(df["tahun"] <= 2015) & (df["loan_status"] == "Charged Off")]
    lgd = float(1 - (co["recoveries"] - co["collection_recovery_fee"]).sum() / (co["loan_amnt"] - co["total_rec_prncp"]).sum())
    acuan_bunga = float(V.loc[V["bulan"] >= batas(T) + 9, "int_rate"].mean())
    langka = ["loan_amnt", "int_rate", "annual_inc", "dti", "fico_range_low", "delinq_2yrs", "inq_last_6mths", "open_acc", "total_acc",
              "pub_rec", "revol_bal", "revol_util", "umur_kredit"]
    konstanta = {"batasTinjau": b1, "batasTolak": b2, "lgd": lgd, "faktorUntung": faktor, "biayaDana": BIAYA, "acuanBunga": acuan_bunga,
                 "bungaSubGrade": {k: round(float(v), 2) for k, v in V.groupby("sub_grade")["int_rate"].median().items()},
                 "rentangUmum": {k: [round(float(x), 2) for x in V[k].quantile([0.01, 0.99])] for k in langka}}
    metrik = {"tahunUji": T, "jumlahUji": len(V), "aucModel": auc, "aucSubGrade": auc_sub, "selisihAuc": [float(x) for x in np.percentile(beda, [2.5, 97.5])],
              "samaDenganPeringkatBulanan": sama, "rasioRugiTerburuk": RASIO_RUGI_TERBURUK,
              "jalur": [{"nama": n, "porsi": float((jalur == i).mean()), "macet12": float(y[jalur == i].mean())} for i, n in enumerate(["setujui", "tinjau", "tolak"])],
              "desil": [{"sampaiPd": float(pd12[desil == i].max()), "pd": float(pd12[desil == i].mean()), "macet": float(y[desil == i].mean())} for i in range(10)],
              "macetSemua": float(y.mean()),
              "kurva": {"model": [round(float(x), 5) for x in tangkap_pd], "subGrade": [round(float(x), 5) for x in tangkap_sub],
                        "jalur": [round(float(x), 5) for x in tangkap]},
              "penghasilan": {"terendah": {"baikTertahan": tertahan(0), "macet12": macet_kuartil(0)}, "tertinggi": {"baikTertahan": tertahan(3), "macet12": macet_kuartil(3)}}}

    # Contoh acuan untuk uji TypeScript: dihitung dari isian formulir, bukan dari kolom asli.
    layak = V[(V["annual_inc"] > 0) & V["dti"].between(0, 100) & V["revol_util"].notna() & V["home_ownership"].isin(RUMAH) & V["inq_last_6mths"].notna()]
    u = pd.concat([layak[jalur[V.index.get_indexer(layak.index)] == i].sample(150, random_state=SEED) for i in range(3)]
                  + [layak[layak["lama_kerja"].isna()].sample(50, random_state=SEED)]).reset_index(drop=True).copy()
    for f in ["loan_amnt", "annual_inc", "dti", "int_rate", "revol_util", "umur_kredit"]:
        u[f] = u[f].astype(float).round(4)
    u["installment"] = angsuran(u["int_rate"] / 1200) * u["loan_amnt"]
    u["bunga_relatif"] = u["int_rate"] - acuan_bunga
    u = tambah_fitur(u)
    Hu = hazard(model, u); Eu, pu = ekonomi(u, Hu, faktor)
    g = model.get_booster()
    kontrib = np.mean([g.predict(xgb.DMatrix(matriks(u, k)), pred_contribs=True)[:, :-1] for k in (0, 1)], axis=0)
    ring = ringkas_model(model)
    isian = ["loan_amnt", "sub_grade", "int_rate", "purpose", "annual_inc", "lama_kerja", "home_ownership", "verification_status", "dti", "fico_range_low",
             "delinq_2yrs", "inq_last_6mths", "open_acc", "total_acc", "pub_rec", "revol_bal", "revol_util", "umur_kredit"]
    acuan = [{"isian": {k: (None if pd.isna(v) else v.item() if hasattr(v, "item") else v) for k, v in u.loc[i, isian].items()},
              "pd12": float(pd_kum(Hu, 2)[i]), "pd36": float(pd_kum(Hu)[i]), "skor": float(pu[i] - Eu[i]), "paparan": float(pu[i]),
              "jalur": ["setujui", "tinjau", "tolak"][int(np.digitize(pu[i] - Eu[i], [b1, b2], right=True))], "kontribusi": [round(float(x), 7) for x in kontrib[i]]}
             for i in range(len(u))]

    tulis(PUBLIK / "model.json", ring, separators=(",", ":"))
    tulis(PUBLIK / "konstanta.json", konstanta, indent=1)
    tulis(PUBLIK / "metrik.json", metrik, indent=1)
    tulis(UJI / "acuan_python.json", acuan, separators=(",", ":"))
    print(json.dumps({**metrik, **{k: v for k, v in konstanta.items() if k != "bungaSubGrade"}}, indent=1))


if __name__ == "__main__":
    main()
