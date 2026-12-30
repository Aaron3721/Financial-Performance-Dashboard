-- ============================================================================
-- Financial Performance Dashboard - Staging to Star Schema ETL SQL Script
-- Demonstrates how raw ERP/GL dumps and budget targets are transformed into facts
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. STAGING TABLE DEFINITIONS (Simulates direct ingestion from raw CSVs)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS stg_general_ledger (
    TransactionID   VARCHAR(50),
    PostingDate     DATE,
    AccountCode     VARCHAR(10),
    AccountName     VARCHAR(100),
    DepartmentCode  VARCHAR(10),
    RegionCode      VARCHAR(10),
    Currency        VARCHAR(5),
    Amount          DECIMAL(15, 2),
    TransactionType VARCHAR(10), -- 'CREDIT' or 'DEBIT'
    Description     VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS stg_budgets (
    BudgetID        VARCHAR(50),
    Year            INT,
    Month           INT,
    Period          VARCHAR(10),
    AccountCode     VARCHAR(10),
    DepartmentCode  VARCHAR(10),
    RegionCode      VARCHAR(10),
    BudgetAmount    DECIMAL(15, 2)
);

-- ----------------------------------------------------------------------------
-- 2. TRANSFORMATION & AGGREGATION: Monthly Actuals vs. Budgets
-- ----------------------------------------------------------------------------

-- Step A: Aggregate raw transactions into monthly account slices
WITH monthly_actuals AS (
    SELECT 
        CAST(strftime('%Y%m15', PostingDate) AS INT) AS DateKey, -- Or TO_CHAR in PostgreSQL
        AccountCode,
        DepartmentCode,
        RegionCode,
        SUM(Amount) AS TotalActual
    FROM stg_general_ledger
    GROUP BY 
        CAST(strftime('%Y%m15', PostingDate) AS INT),
        AccountCode,
        DepartmentCode,
        RegionCode
),

-- Step B: Join monthly actuals with approved budget allocations
combined_financials AS (
    SELECT
        COALESCE(a.DateKey, CAST(b.Year * 10000 + b.Month * 100 + 15 AS INT)) AS DateKey,
        COALESCE(a.AccountCode, b.AccountCode) AS AccountCode,
        COALESCE(a.DepartmentCode, b.DepartmentCode) AS DepartmentCode,
        COALESCE(a.RegionCode, b.RegionCode) AS RegionCode,
        COALESCE(a.TotalActual, 0.00) AS ActualAmount,
        COALESCE(b.BudgetAmount, 0.00) AS BudgetAmount,
        COALESCE(a.TotalActual, 0.00) - COALESCE(b.BudgetAmount, 0.00) AS VarianceAmount,
        CASE 
            WHEN COALESCE(b.BudgetAmount, 0.00) = 0 THEN 0.00
            ELSE ROUND(((COALESCE(a.TotalActual, 0.00) - b.BudgetAmount) / b.BudgetAmount) * 100, 2)
        END AS VariancePercent
    FROM monthly_actuals a
    FULL OUTER JOIN stg_budgets b
        ON a.AccountCode = b.AccountCode
        AND a.DepartmentCode = b.DepartmentCode
        AND a.RegionCode = b.RegionCode
        AND a.DateKey = CAST(b.Year * 10000 + b.Month * 100 + 15 AS INT)
)

-- Step C: Surrogate Key Lookup and Load into Fact_Financials
INSERT INTO Fact_Financials (
    FactKey,
    DateKey,
    AccountKey,
    DepartmentKey,
    RegionKey,
    ActualAmount,
    BudgetAmount,
    VarianceAmount,
    VariancePercent
)
SELECT 
    ROW_NUMBER() OVER (ORDER BY c.DateKey, c.AccountCode, c.DepartmentCode) + 100000 AS FactKey,
    c.DateKey,
    acc.AccountKey,
    dept.DepartmentKey,
    reg.RegionKey,
    c.ActualAmount,
    c.BudgetAmount,
    c.VarianceAmount,
    c.VariancePercent
FROM combined_financials c
JOIN Dim_Account acc ON c.AccountCode = acc.AccountCode
JOIN Dim_Department dept ON c.DepartmentCode = dept.DepartmentCode
JOIN Dim_Region reg ON c.RegionCode = reg.RegionCode;

