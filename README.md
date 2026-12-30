# Financial Performance Dashboard: Business Analytics & Data Warehousing

A complete, production-grade business intelligence, data warehousing, and interactive web analytics project designed for monitoring corporate profitability, operational expenses, budget variance, and liquidity trends.

---

## Project Structure

```text
financial-performance-analytics/
├── .gitignore
├── LICENSE
├── README.md
├── requirements.txt
├── start_dashboard.bat                        # One-click Windows launcher for the web portal
├── data/
│   ├── raw/                                   # Raw ERP transaction dumps & budget plans
│   │   ├── raw_general_ledger.csv             # 4,896 line-item accounting journal transactions
│   │   ├── raw_budgets.csv                    # 2,448 monthly departmental budget targets
│   │   └── raw_cashflow.csv                   # 108 cash inflow, outflow, and net movement records
│   └── processed_star_schema/                 # Clean Star Schema tables ready for BI tools
│       ├── Dim_Date.csv                       # 3-Year calendar & fiscal periods (1,096 days)
│       ├── Dim_Account.csv                    # Chart of Accounts & P&L hierarchy (17 accounts)
│       ├── Dim_Department.csv                 # Cost centers & leadership metadata (6 departments)
│       ├── Dim_Region.csv                     # Geographic business units & currencies (4 regions)
│       ├── Fact_Financials.csv                # 2,448 monthly actual vs. budget facts
│       └── Fact_CashFlow.csv                  # 108 monthly cash flow statement facts
├── scripts/
│   ├── generate_and_etl.ps1                   # Native PowerShell pipeline (builds all data & marts)
│   └── etl_pipeline.py                        # Python (Pandas/SQLite) ETL reference pipeline
├── sql/
│   ├── 01_create_schema.sql                   # Data warehouse DDL (ANSI SQL Star Schema)
│   ├── 02_etl_staging_to_marts.sql            # SQL ETL staging-to-fact transformation logic
│   └── 03_kpi_reporting_queries.sql           # Production queries (P&L, Pareto, YoY, Overruns)
├── powerbi/
│   ├── dashboard.pbix                         # Power BI Desktop workbook
│   └── DAX_Measures_Library.dax               # 25+ DAX measures (Revenue, Margins, YoY, Status)
├── tableau/
│   └── Tableau_Calculated_Fields.txt          # Tableau calculated fields
├── website/
│   ├── index.html                             # Interactive 7-tab financial analytics web portal
│   ├── app.js                                 # Client-side reactive calculation & Chart.js engine
│   ├── data.js                                # Pre-compiled Star Schema JSON data layer
│   └── serve.ps1                              # Lightweight local PowerShell HTTP server
└── docs/
    ├── Data_Dictionary.md                     # Full schema metadata and field specifications
    └── Financial_Analytics_Project_Report.md  # Comprehensive project report & insights
```

---

## Financial Highlights (3-Year Aggregated)

| Financial Metric | Actual Amount ($) | Budget Target ($) | Variance / Margin |
| :--- | :--- | :--- | :--- |
| **Gross Revenue** | **$26,915,246.04** | **$26,003,970.00** | **+3.50%** (Favorable) |
| **Cost of Goods Sold (COGS)** | **$4,988,927.98** | - | **18.54%** of Revenue |
| **Gross Profit** | **$21,926,318.06** | - | **81.46%** Gross Margin |
| **Operating Expenses (OPEX)** | **$15,175,169.19** | - | **56.38%** of Revenue |
| **Operating Profit (EBIT)** | **$6,751,148.87** | - | **25.08%** Operating Margin |
| **Net Income** | **$5,234,359.88** | - | **19.45%** Net Margin |

---

## Quick Start

### 1. Interactive Web Portal
* **Direct Open:** Open `website/index.html` in any modern browser (or double-click `start_dashboard.bat` on Windows).
* **Local HTTP Server:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File "website\serve.ps1"
  ```

### 2. Data Pipeline (ETL)
* **PowerShell:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File "scripts\generate_and_etl.ps1"
  ```
* **Python (Pandas + SQLite):**
  ```bash
  pip install -r requirements.txt
  python scripts/etl_pipeline.py
  ```

### 3. Power BI & SQL
* **Power BI:** Open `powerbi/dashboard.pbix` in Power BI Desktop (measures are in `powerbi/DAX_Measures_Library.dax`).
* **SQL:** Run `sql/01_create_schema.sql`, `sql/02_etl_staging_to_marts.sql`, and `sql/03_kpi_reporting_queries.sql` on PostgreSQL, MySQL, SQLite, or Snowflake.

---

## Documentation
* [Data Dictionary](docs/Data_Dictionary.md) — Schema metadata and field specifications
* [Financial Analytics Project Report](docs/Financial_Analytics_Project_Report.md) — Project summary & analytical findings
