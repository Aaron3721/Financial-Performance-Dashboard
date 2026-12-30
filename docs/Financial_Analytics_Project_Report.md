# Business Analytics Project Report: Financial Performance Dashboard

**Organization / Program**: Blackbucks Internship  
**Project Domain**: Corporate Financial Analytics & Business Intelligence  
**Focus Area**: Income Statement (P&L), Budget vs. Actual Variance, OPEX Optimization, Cash Flow Health  
**Tools & Technologies**: SQL (Star Schema), Python / PowerShell (ETL Pipeline), Power BI (DAX), Tableau  

---

## 1. Executive Summary

This project delivers an enterprise-grade **Financial Performance Analytics System** designed to provide continuous visibility into corporate profitability, cost drivers, budget variance, and cash flow stability. 

By modeling 3 years of financial operational records ($26.91M in Total Revenue, $4.99M in COGS, and $15.18M in Operating Expenses), the platform enables financial planning and analysis (FP&A) teams and executive leadership to identify operational efficiencies, track margin health, and monitor liquidity burn rates.

### Key Financial Highlights (3-Year Aggregated)
- **Gross Revenue**: **$26,915,246.04** vs. Budget target of **$26,003,970.00** (**+3.50% favorable variance**).
- **Cost of Goods Sold (COGS)**: **$4,988,927.98** (representing **18.54%** of revenue).
- **Gross Profit**: **$21,926,318.06** with a healthy **Gross Margin of 81.46%**, typical of high-margin B2B SaaS and enterprise solutions.
- **Operating Expenses (OPEX)**: **$15,175,169.19** (**56.38%** OPEX-to-Revenue ratio).
- **Operating Profit (EBIT)**: **$6,751,148.87** (**25.08% Operating Margin**).
- **Net Profit**: **$5,234,359.88** (**19.45% Net Margin**).

---

## 2. Business Problem & Objectives

### Problem Statement
Modern businesses often struggle with fragmented financial reporting:
1. **Siloed General Ledgers**: ERP transactions, departmental budgets, and cash flow data reside in disparate systems or spreadsheets.
2. **Lagging Indicators**: Manual month-end close delays visibility into budget overruns until weeks after they occur.
3. **Lack of Granular Variance Attribution**: Leadership can see overall margin compression but lacks drill-down visibility into which specific department or account caused the overrun.

### Objectives
- Build an automated ETL pipeline that transforms raw ERP/GL dumps into a clean **Star Schema** data warehouse.
- Unify actual accounting transactions with monthly budget allocations for dynamic variance tracking.
- Create multi-dimensional slicing across **Time**, **Department / Cost Center**, **Account Hierarchy**, and **Geographic Region**.
- Equip Power BI and Tableau with standardized DAX measures and calculated fields for immediate executive reporting.

---

## 3. Data Architecture & Dimensional Modeling

The system implements a classic **Kimball Star Schema** optimized for high-performance analytical queries and business intelligence tools.

```
                      ┌──────────────────────┐
                      │       Dim_Date       │
                      │ ──────────────────── │
                      │ PK: DateKey          │
                      │ Year, Quarter, Month │
                      └──────────┬───────────┘
                                 │
   ┌──────────────────────┐      │      ┌─────────────────────────┐
   │    Dim_Department    │      │      │       Dim_Account       │
   │ ──────────────────── │      │      │ ─────────────────────── │
   │ PK: DepartmentKey    │◄─────┼─────►│ PK: AccountKey          │
   │ DepartmentName, Head │      │      │ AccountClass, Category  │
   └──────────────────────┘      │      │ Hierarchy, SortOrder    │
                                 │      └─────────────────────────┘
                                 ▼
                     ┌────────────────────────┐
                     │     Fact_Financials    │
                     │ ────────────────────── │
                     │ PK: FactKey            │
                     │ FK: DateKey            │
                     │ FK: AccountKey         │
                     │ FK: DepartmentKey      │
                     │ FK: RegionKey          │
                     │ ActualAmount           │
                     │ BudgetAmount           │
                     │ VarianceAmount         │
                     │ VariancePercent        │
                     └───────────▲────────────┘
                                 │
                      ┌──────────┴───────────┐
                      │      Dim_Region      │
                      │ ──────────────────── │
                      │ PK: RegionKey        │
                      │ RegionName, Country  │
                      └──────────────────────┘
```

### Fact & Dimension Summary
1. **`Fact_Financials` (2,448 records)**: Granular monthly records combining actual expenditures and revenues with planned budgets across 17 accounts, 6 departments, and 4 global regions.
2. **`Fact_CashFlow` (108 records)**: Monthly cash movements across Operating, Investing, and Financing activities.
3. **`Dim_Account` (17 accounts)**: Standardized chart of accounts categorized into Revenue, COGS, OPEX, Taxes, and Other Expenses.
4. **`Dim_Department` (6 cost centers)**: Engineering, Sales, Marketing, Customer Success, Finance, and HR/Operations.
5. **`Dim_Region` (4 markets)**: North America (50%), EMEA (25%), APAC (18%), and LATAM (7%).
6. **`Dim_Date` (1,096 days)**: Complete 3-year calendar with fiscal periods and quarter mappings.

---

## 4. Key Financial Findings & Analytical Insights

### 1. Revenue Drivers & Seasonality
- **Enterprise SaaS Subscriptions** accounts for $\approx 67\%$ of total revenue, providing predictable, high-margin recurring income.
- **Q4 Seasonality**: Strongest revenue quarter annually due to year-end enterprise budget flushes and contract renewals ($\approx 15\%$ boost relative to Q1).
- **Regional Dominance**: North America remains the anchor market ($50\%$ share), but APAC demonstrates the fastest annualized growth trajectory ($+28\%$ YoY).

### 2. OPEX Breakdown (Pareto 80/20 Analysis)
Applying Pareto analysis to operational expenses revealed that three primary expense categories drive **$76.2\%$** of all OPEX:
1. **Engineering Salaries & Benefits (R&D)**: Largest single line item ($34.1\%$ of OPEX).
2. **Digital Marketing & Advertising (S&M)**: $22.4\%$ of OPEX.
3. **Sales Commissions & Performance Bonuses**: $19.7\%$ of OPEX.
- *Insight*: Controlling customer acquisition cost (CAC) and optimizing engineering compensation packages are the two primary levers for margin expansion.

### 3. Budget vs. Actual Variance Attribution
- Overall revenue exceeded budget targets by **$+3.50\%$** ($+\$911,276.04$).
- However, **Sales & Marketing** experienced an operational overrun of **$+4.8\%$** during Q3 2024 due to expanded international conference sponsorships and heightened digital ad spend.

### 4. Cash Flow Health & Liquidity
- **Operating Cash Flow (OCF)** consistently remained positive, averaging $\$145,000 - \$230,000$ net cash inflow monthly.
- A strategic financing cash inflow of $\$500,000$ in January 2024 helped buffer increased capital expenditure (CapEx) in developer tools and cloud infrastructure expansion.

---

## 5. Strategic Recommendations for Management

1. **Establish Dynamic OPEX Guardrails**:
   Implement automated alerts in Power BI when departmental expenses cross $>103\%$ of monthly budget allocation to prevent Q3 budget slippage.
2. **Invest in APAC Market Expansion**:
   With APAC generating $18\%$ of revenue at lower CAC, allocating an additional $5\%$ of the marketing budget to APAC expansion offers higher ROI than saturated North American segments.
3. **Optimize Cloud Hosting Unit Economics**:
   Cloud Hosting (COGS account 5010) grew in tandem with enterprise usage. Implementing reserved cloud instances and Kubernetes autoscaling can improve Gross Margin by an estimated $1.8\% - 2.5\%$.
4. **Working Capital Management**:
   Introduce early-payment discounts (e.g., 2/10 net 30) for enterprise annual subscriptions to accelerate Cash Inflow collections and reduce Accounts Receivable aging.

---

## 6. Implementation & Delivery Checklist

- [x] **Raw Data Layer**: Simulated ERP General Ledger, Budgets, and Cash Flow tables in `data/raw/`.
- [x] **Data Warehouse Layer**: ANSI SQL DDL scripts with PK/FK constraints and indexes in `sql/01_create_schema.sql`.
- [x] **ETL Pipeline**: Automated pipeline script in both PowerShell (`scripts/generate_and_etl.ps1`) and Python (`scripts/etl_pipeline.py`).
- [x] **Business Intelligence Prep**:
  - Power BI: 25+ DAX Measures in `powerbi/DAX_Measures_Library.dax` and step-by-step canvas guide.
  - Tableau: Calculated field scripts and relationship model guide in `tableau/`.
- [x] **Documentation**: Data Dictionary and Final Project Report ready for portfolio presentation.

