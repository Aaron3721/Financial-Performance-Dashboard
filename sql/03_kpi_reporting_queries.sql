-- ============================================================================
-- Financial Performance Dashboard - Production SQL KPI & Analytical Queries
-- Used for validation, automated reporting, and ad-hoc executive analyses
-- ============================================================================

-- ----------------------------------------------------------------------------
-- QUERY 1: Executive Income Statement (P&L) Summary by Year & Quarter
-- Computes Revenue, COGS, Gross Profit, OPEX, EBIT, Taxes, and Net Income
-- ----------------------------------------------------------------------------
SELECT 
    d.Year,
    d.Quarter,
    ROUND(SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END), 2) AS TotalRevenue,
    ROUND(SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END), 2) AS TotalCOGS,
    ROUND(
        SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END), 2
    ) AS GrossProfit,
    ROUND(
        (SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END)) /
        NULLIF(SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END), 0) * 100, 2
    ) AS GrossMarginPct,
    ROUND(SUM(CASE WHEN a.AccountClass = 'OPEX' THEN f.ActualAmount ELSE 0 END), 2) AS OperatingExpenses,
    ROUND(
        SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass = 'OPEX' THEN f.ActualAmount ELSE 0 END), 2
    ) AS OperatingProfit_EBIT,
    ROUND(
        (SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass = 'OPEX' THEN f.ActualAmount ELSE 0 END)) /
        NULLIF(SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END), 0) * 100, 2
    ) AS OperatingMarginPct,
    ROUND(SUM(CASE WHEN a.AccountClass IN ('Tax', 'Other Expense') THEN f.ActualAmount ELSE 0 END), 2) AS TaxesAndOther,
    ROUND(
        SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass = 'OPEX' THEN f.ActualAmount ELSE 0 END) -
        SUM(CASE WHEN a.AccountClass IN ('Tax', 'Other Expense') THEN f.ActualAmount ELSE 0 END), 2
    ) AS NetIncome,
    ROUND(
        (SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass = 'COGS' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass = 'OPEX' THEN f.ActualAmount ELSE 0 END) -
         SUM(CASE WHEN a.AccountClass IN ('Tax', 'Other Expense') THEN f.ActualAmount ELSE 0 END)) /
        NULLIF(SUM(CASE WHEN a.AccountClass = 'Revenue' THEN f.ActualAmount ELSE 0 END), 0) * 100, 2
    ) AS NetMarginPct
FROM Fact_Financials f
JOIN Dim_Date d ON f.DateKey = d.DateKey
JOIN Dim_Account a ON f.AccountKey = a.AccountKey
GROUP BY d.Year, d.Quarter
ORDER BY d.Year, d.Quarter;


-- ----------------------------------------------------------------------------
-- QUERY 2: Department-Level Budget vs. Actual Variance & Overrun Alert
-- Identifies cost centers that exceeded allocated budgets
-- ----------------------------------------------------------------------------
SELECT 
    dpt.DepartmentName,
    dpt.DepartmentHead,
    ROUND(SUM(f.ActualAmount), 2) AS TotalActualSpend,
    ROUND(SUM(f.BudgetAmount), 2) AS TotalBudgetedSpend,
    ROUND(SUM(f.ActualAmount) - SUM(f.BudgetAmount), 2) AS VarianceAmount,
    ROUND(((SUM(f.ActualAmount) - SUM(f.BudgetAmount)) / NULLIF(SUM(f.BudgetAmount), 0)) * 100, 2) AS VariancePct,
    CASE 
        WHEN SUM(f.ActualAmount) > SUM(f.BudgetAmount) * 1.05 THEN 'ALERT: Significant Overrun (>5%)'
        WHEN SUM(f.ActualAmount) > SUM(f.BudgetAmount) THEN 'WARNING: Over Budget (0-5%)'
        ELSE 'ON TRACK: Under Budget'
    END AS BudgetStatus
FROM Fact_Financials f
JOIN Dim_Department dpt ON f.DepartmentKey = dpt.DepartmentKey
JOIN Dim_Account a ON f.AccountKey = a.AccountKey
WHERE a.AccountClass IN ('COGS', 'OPEX') -- Focus on costs and expenditures
GROUP BY dpt.DepartmentName, dpt.DepartmentHead
ORDER BY VarianceAmount DESC;


-- ----------------------------------------------------------------------------
-- QUERY 3: OPEX Pareto Analysis (80/20 Rule on Expenses)
-- Ranks expense categories by cumulative contribution to total operational spend
-- ----------------------------------------------------------------------------
WITH expense_totals AS (
    SELECT 
        a.AccountName,
        a.AccountCategory,
        SUM(f.ActualAmount) AS CategorySpend
    FROM Fact_Financials f
    JOIN Dim_Account a ON f.AccountKey = a.AccountKey
    WHERE a.AccountClass = 'OPEX'
    GROUP BY a.AccountName, a.AccountCategory
),
ranked_expenses AS (
    SELECT 
        AccountName,
        AccountCategory,
        CategorySpend,
        SUM(CategorySpend) OVER () AS TotalOpexSpend,
        SUM(CategorySpend) OVER (ORDER BY CategorySpend DESC) AS RunningTotalSpend
    FROM expense_totals
)
SELECT 
    AccountName,
    AccountCategory,
    ROUND(CategorySpend, 2) AS CategorySpend,
    ROUND((CategorySpend / TotalOpexSpend) * 100, 2) AS PctOfTotalOpex,
    ROUND((RunningTotalSpend / TotalOpexSpend) * 100, 2) AS CumulativePct,
    CASE 
        WHEN (RunningTotalSpend / TotalOpexSpend) <= 0.80 THEN 'Core 80% Cost Driver'
        ELSE 'Remaining 20%'
    END AS ParetoClass
FROM ranked_expenses
ORDER BY CategorySpend DESC;


-- ----------------------------------------------------------------------------
-- QUERY 4: Regional Revenue Growth & Market Share
-- Evaluates market expansion and regional revenue contribution
-- ----------------------------------------------------------------------------
SELECT 
    r.RegionName,
    r.MarketTier,
    d.Year,
    ROUND(SUM(f.ActualAmount), 2) AS RegionalRevenue,
    ROUND(
        SUM(f.ActualAmount) / 
        SUM(SUM(f.ActualAmount)) OVER (PARTITION BY d.Year) * 100, 2
    ) AS MarketSharePct
FROM Fact_Financials f
JOIN Dim_Region r ON f.RegionKey = r.RegionKey
JOIN Dim_Date d ON f.DateKey = d.DateKey
JOIN Dim_Account a ON f.AccountKey = a.AccountKey
WHERE a.AccountClass = 'Revenue'
GROUP BY r.RegionName, r.MarketTier, d.Year
ORDER BY d.Year, RegionalRevenue DESC;


-- ----------------------------------------------------------------------------
-- QUERY 5: Monthly Cash Flow Health & Net Liquidity Burn
-- Monitors Operating vs Investing vs Financing net cash movements
-- ----------------------------------------------------------------------------
SELECT 
    d.Year,
    d.MonthYear,
    ROUND(SUM(CASE WHEN c.Category = 'Operating Activities' THEN c.NetCashFlow ELSE 0 END), 2) AS OperatingCashFlow,
    ROUND(SUM(CASE WHEN c.Category = 'Investing Activities' THEN c.NetCashFlow ELSE 0 END), 2) AS InvestingCashFlow,
    ROUND(SUM(CASE WHEN c.Category = 'Financing Activities' THEN c.NetCashFlow ELSE 0 END), 2) AS FinancingCashFlow,
    ROUND(SUM(c.NetCashFlow), 2) AS NetMonthlyCashChange
FROM Fact_CashFlow c
JOIN Dim_Date d ON c.DateKey = d.DateKey
GROUP BY d.Year, d.MonthNumber, d.MonthYear
ORDER BY d.Year, d.MonthNumber;

