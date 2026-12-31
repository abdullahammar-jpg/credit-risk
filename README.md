# Tera: credit risk calculator

Tera estimates how likely a loan applicant is to default, recommends **Approve**, **Review** or **Decline**, and shows the reasons. It scores one applicant at a time or up to 10,000 from a CSV file.

**[Open the live site](https://credit-risk-virid.vercel.app)**

![Landing page with three cards labelled Approve, Review and Decline](docs/images/landing.jpg)

This is a portfolio project. It is not a banking service or financial advice.

## What it does

- **Assesses one applicant.** A short step-by-step form leads to a recommendation, the chance of default over 12 and 36 months, the expected loss and the monthly payment.
- **Explains the result.** It shows which factors raise or lower the risk. For Review and Decline, it also lists what an analyst should check next.
- **Assesses a CSV file.** It checks every row, explains what needs fixing, ranks the applicants and lets you download the results.
- **Keeps the data private.** The model runs in the browser, so applicant data is never sent to a server or saved.

| Recommendation | Reasons and next checks |
|---|---|
| ![Result page showing Decline with a 16.1% chance of default](docs/images/result.jpg) | ![Factors that raise and lower the risk, followed by three things to check](docs/images/reasons.jpg) |

![Results for 50 applicants from a CSV file, grouped by recommendation](docs/images/batch.jpg)

## Results

Measured on 99,625 loans from 2017 that the model never trained on. The outcome is default within 12 months, which happened to 4.0% of them.

| | AUC |
|---|---|
| Tera | **0.712** |
| Lending Club sub-grade alone | 0.705 |

The gain is small but consistent (95% interval: 0.004 to 0.009). Lending Club's own sub-grade already captures most of the risk, so the model works best as a second check.

| Recommendation | Share of loans | Defaulted within 12 months |
|---|---|---|
| Approve | 80% | 2.9% |
| Review | 10% | 6.7% |
| Decline | 10% | 10.1% |

The cut-offs between the three groups were set on these same 2017 loans, so the table shows how well the groups separate, not how they would perform on new loans.

## How it works

1. **Model.** An XGBoost survival model with 500 trees estimates the chance of default in each 6-month interval of a 36-month loan. This lets it learn from loans that haven't finished yet without looking into the future.
2. **Recommendation.** The score weighs expected loss against expected profit, using the interest rate, the remaining balance and an assumed 4% yearly cost.
3. **Explanation.** TreeSHAP measures how much each factor moved this applicant's estimate. The "What to check next" list comes from [hand-written rules](src/risiko/saran.ts), not from the model.
4. **In the browser.** The trees are exported from Python to JSON and scored in TypeScript. Tests compare both versions on 500 loans.

The research behind it is in [`credit_risk_bank_v7.ipynb`](credit_risk_bank_v7.ipynb): leakage checks, validation by year, model comparison (logistic regression, boosting and neural networks), calibration, stress tests and fairness. The notebook's model uses more credit history fields than the form asks for, so its scores differ slightly.

**Built with** Python, XGBoost, pandas, React, TypeScript, Vite, Vitest and Playwright.

## Data

The data comes from [All Lending Club loan data](https://www.kaggle.com/datasets/wordsforthewise/lending-club) on Kaggle (`accepted_2007_to_2018Q4.csv`). I kept only 36-month loans and saved them as two files:

| File | Contents |
|---|---|
| `data/lc_sampai_2015.parquet` | All 618,731 loans issued from 2007 to 2015 |
| `data/lc_2016_2017.parquet` | A random sample of 200,000 loans issued in 2016 and 2017 |

These files are not in the repository. You only need them to retrain the model, not to run the site. The columns used are listed in `KOLOM` in [`model/latih_ekspor.py`](model/latih_ekspor.py).

## Limits

- **36-month loans only.** Other loan terms are not supported.
- **American loans, 2007 to 2017.** Results don't carry over directly to other countries, including Indonesia, or to today's economy.
- **Approved loans only.** The data has no rejected applicants, so the model hasn't seen the riskiest ones.
- **It underestimates high risk.** In the riskiest tenth of the 2017 loans, it predicted 9.0% defaults and 11.2% happened. On 2015 loans, actual losses ran 35% above the estimate.
- **It is harder on lower incomes.** Among borrowers who didn't default within 12 months, 39% in the lowest income quarter were marked Review or Decline, against 4% in the highest.
- **Fairness is only partly tested.** The data has no gender, race or age.

## Run it locally

You need [Node.js](https://nodejs.org) 26, or 24.15 or later in the 24 series.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Tests the calculations, including the match with Python |
| `npm run build` | Checks types and builds the site into `dist/` |
| `npm run e2e` | Tests the built site in Microsoft Edge. Run the build first |
| `npm run model` | Trains and exports the model. Later runs reuse the trained model unless you add `-- --latih-ulang` |

`npm run model` needs the data files above and Python with pandas, pyarrow, SciPy, scikit-learn and XGBoost.

To try the CSV page, use the files in [`contoh-csv/`](contoh-csv). The 50 sample applicants are anonymous Lending Club loans from 2017. If you host the site elsewhere, send unknown addresses to `index.html` so `/calculator` and `/batch` open directly.

## Project structure

| Folder | Contents |
|---|---|
| `src/risiko/` | Scoring, explanations and next checks |
| `src/kalkulator/` | Form and result page |
| `src/massal/` | CSV reading, checks and results |
| `src/beranda/` | Landing page sections |
| `model/` | Python script that trains and exports the model |
| `public/model/` | Exported model and its metrics |
| `e2e/` | Browser tests |
| `docs/` | Design documents and plans |

Code comments, file names and design documents are in Indonesian.

## Author

Abdullah Ammar Rabbaniyyin, on [GitHub](https://github.com/abdullahammar-jpg) and [LinkedIn](https://www.linkedin.com/in/abdullah-ammar-rabbaniyyin)
