<#
================================================================================
Financial Performance Dashboard - Data Generator & ETL Pipeline
Description: Generates multi-year raw transactional records, budgets, and cash flow data,
             then cleans, normalizes, and transforms them into a clean Star Schema
             ready for Power BI, Tableau, and SQL reporting.
================================================================================
#>

Write-Host ">>> Starting Financial Performance ETL Pipeline..." -ForegroundColor Cyan

# Define Directories
$rawDir = "data\raw"
$starDir = "data\processed_star_schema"

# -----------------------------------------------------------------------------
# 1. METADATA DEFINITIONS
# -----------------------------------------------------------------------------
$departments = @(
    @{ Key = 1; Code = "D101"; Name = "Engineering & Product"; Head = "Elena Vance"; CostCenter = "CC-ENG" },
    @{ Key = 2; Code = "D102"; Name = "Sales & Biz Dev"; Head = "Marcus Sterling"; CostCenter = "CC-SLS" },
    @{ Key = 3; Code = "D103"; Name = "Marketing & Growth"; Head = "Sophia Chen"; CostCenter = "CC-MKT" },
    @{ Key = 4; Code = "D104"; Name = "Customer Success"; Head = "David Kim"; CostCenter = "CC-CS" },
    @{ Key = 5; Code = "D105"; Name = "Finance & Legal"; Head = "Rachel Adams"; CostCenter = "CC-FIN" },
    @{ Key = 6; Code = "D106"; Name = "HR & Operations"; Head = "Carlos Ortiz"; CostCenter = "CC-OPS" }
)

$regions = @(
    @{ Key = 1; Code = "REG-NA"; Name = "North America"; MarketTier = "Tier 1"; Country = "USA / Canada"; Currency = "USD" },
    @{ Key = 2; Code = "REG-EMEA"; Name = "EMEA"; MarketTier = "Tier 1"; Country = "UK / Germany / France"; Currency = "USD" },
    @{ Key = 3; Code = "REG-APAC"; Name = "APAC"; MarketTier = "Tier 2"; Country = "Singapore / India / Japan"; Currency = "USD" },
    @{ Key = 4; Code = "REG-LATAM"; Name = "LATAM"; MarketTier = "Tier 3"; Country = "Brazil / Mexico"; Currency = "USD" }
)

$accounts = @(
    # Revenues
    @{ Key = 1; Code = "4010"; Name = "Enterprise SaaS Subscriptions"; Class = "Revenue"; Category = "Software"; Statement = "Income Statement"; Hierarchy = "1. Operating Revenue"; SortOrder = 10 },
    @{ Key = 2; Code = "4020"; Name = "Professional Services & Consulting"; Class = "Revenue"; Category = "Services"; Statement = "Income Statement"; Hierarchy = "1. Operating Revenue"; SortOrder = 20 },
    @{ Key = 3; Code = "4030"; Name = "Cloud Platform & API Usage"; Class = "Revenue"; Category = "Usage-based"; Statement = "Income Statement"; Hierarchy = "1. Operating Revenue"; SortOrder = 30 },
    @{ Key = 4; Code = "4040"; Name = "Support & Maintenance Contracts"; Class = "Revenue"; Category = "Maintenance"; Statement = "Income Statement"; Hierarchy = "1. Operating Revenue"; SortOrder = 40 },
    
    # Cost of Goods Sold (COGS)
    @{ Key = 5; Code = "5010"; Name = "Cloud Hosting & Datacenter (AWS/Azure)"; Class = "COGS"; Category = "Infrastructure"; Statement = "Income Statement"; Hierarchy = "2. Cost of Revenue"; SortOrder = 50 },
    @{ Key = 6; Code = "5020"; Name = "Third-Party APIs & Software Licenses"; Class = "COGS"; Category = "Software"; Statement = "Income Statement"; Hierarchy = "2. Cost of Revenue"; SortOrder = 60 },
    @{ Key = 7; Code = "5030"; Name = "Direct Delivery & Client Support Labor"; Class = "COGS"; Category = "Labor"; Statement = "Income Statement"; Hierarchy = "2. Cost of Revenue"; SortOrder = 70 },
    
    # OPEX - R&D
    @{ Key = 8; Code = "6010"; Name = "Engineering Salaries & Benefits"; Class = "OPEX"; Category = "R&D"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 80 },
    @{ Key = 9; Code = "6020"; Name = "Dev Tools & DevOps Infrastructure"; Class = "OPEX"; Category = "R&D"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 90 },
    
    # OPEX - S&M
    @{ Key = 10; Code = "6110"; Name = "Digital Marketing & Advertising"; Class = "OPEX"; Category = "Sales & Marketing"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 100 },
    @{ Key = 11; Code = "6120"; Name = "Sales Commissions & Performance Bonuses"; Class = "OPEX"; Category = "Sales & Marketing"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 110 },
    @{ Key = 12; Code = "6130"; Name = "Corporate Events, Conferences & Travel"; Class = "OPEX"; Category = "Sales & Marketing"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 120 },
    
    # OPEX - G&A
    @{ Key = 13; Code = "6210"; Name = "Executive & General Admin Salaries"; Class = "OPEX"; Category = "General & Admin"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 130 },
    @{ Key = 14; Code = "6220"; Name = "Legal, Audit & Professional Fees"; Class = "OPEX"; Category = "General & Admin"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 140 },
    @{ Key = 15; Code = "6230"; Name = "Office Facilities & Operations"; Class = "OPEX"; Category = "General & Admin"; Statement = "Income Statement"; Hierarchy = "3. Operating Expenses"; SortOrder = 150 },
    
    # Non-Operating / Tax
    @{ Key = 16; Code = "7010"; Name = "Interest Expense & Bank Fees"; Class = "Other Expense"; Category = "Financial Expense"; Statement = "Income Statement"; Hierarchy = "4. Other Non-Operating"; SortOrder = 160 },
    @{ Key = 17; Code = "7020"; Name = "Corporate Income Tax Provision"; Class = "Tax"; Category = "Taxation"; Statement = "Income Statement"; Hierarchy = "5. Taxes"; SortOrder = 170 }
)

# -----------------------------------------------------------------------------
# 2. GENERATE DIMENSION TABLES (STAR SCHEMA)
# -----------------------------------------------------------------------------
Write-Host ">>> Building Dimension Tables..." -ForegroundColor Green

# 2a. Dim_Department
$departments | ForEach-Object {
    [PSCustomObject]@{
        DepartmentKey  = $_.Key
        DepartmentCode = $_.Code
        DepartmentName = $_.Name
        DepartmentHead = $_.Head
        CostCenterCode = $_.CostCenter
    }
} | Export-Csv -Path "$starDir\Dim_Department.csv" -NoTypeInformation

# 2b. Dim_Region
$regions | ForEach-Object {
    [PSCustomObject]@{
        RegionKey  = $_.Key
        RegionCode = $_.Code
        RegionName = $_.Name
        MarketTier = $_.MarketTier
        Country    = $_.Country
        Currency   = $_.Currency
    }
} | Export-Csv -Path "$starDir\Dim_Region.csv" -NoTypeInformation

# 2c. Dim_Account
$accounts | ForEach-Object {
    [PSCustomObject]@{
        AccountKey         = $_.Key
        AccountCode        = $_.Code
        AccountName        = $_.Name
        AccountClass       = $_.Class
        AccountCategory    = $_.Category
        FinancialStatement = $_.Statement
        ReportHierarchy    = $_.Hierarchy
        SortOrder          = $_.SortOrder
    }
} | Export-Csv -Path "$starDir\Dim_Account.csv" -NoTypeInformation

# 2d. Dim_Date (Covering 3 Years: 2023, 2024, 2025)
$startDate = [DateTime]::new(2023, 1, 1)
$endDate   = [DateTime]::new(2025, 12, 31)
$currentDate = $startDate
$dateList = [System.Collections.Generic.List[PSCustomObject]]::new()

while ($currentDate -le $endDate) {
    $dateKey = [int]$currentDate.ToString("yyyyMMdd")
    $qtr = [Math]::Ceiling($currentDate.Month / 3.0)
    
    # Fiscal Year (assuming calendar year = fiscal year for standard SaaS/Enterprise)
    $dateList.Add([PSCustomObject]@{
        DateKey       = $dateKey
        Date          = $currentDate.ToString("yyyy-MM-dd")
        Year          = $currentDate.Year
        Quarter       = "Q" + $qtr
        QuarterYear   = "Q$qtr " + $currentDate.Year
        MonthNumber   = $currentDate.Month
        MonthName     = $currentDate.ToString("MMMM")
        MonthYear     = $currentDate.ToString("MMM yyyy")
        DayOfMonth    = $currentDate.Day
        DayOfWeekName = $currentDate.ToString("dddd")
        IsWeekend     = if ($currentDate.DayOfWeek -in @([DayOfWeek]::Saturday, [DayOfWeek]::Sunday)) { "Yes" } else { "No" }
        FiscalYear    = "FY" + $currentDate.Year
        FiscalQuarter = "FQ" + $qtr
    })
    $currentDate = $currentDate.AddDays(1)
}
$dateList | Export-Csv -Path "$starDir\Dim_Date.csv" -NoTypeInformation

# -----------------------------------------------------------------------------
# 3. GENERATE FACT FINANCIALS & RAW TRANSACTIONS
# -----------------------------------------------------------------------------
Write-Host ">>> Generating Financial Transactions, Budgets, and Fact Records..." -ForegroundColor Green

$factFinancials = [System.Collections.Generic.List[PSCustomObject]]::new()
$rawTransactions = [System.Collections.Generic.List[PSCustomObject]]::new()
$rawBudgets = [System.Collections.Generic.List[PSCustomObject]]::new()

$factId = 100000
$txId = 500000

# Base Monthly Baselines per Account
$baseAccountBudgets = @{
    1 = 380000  # Enterprise SaaS Subscriptions
    2 = 95000   # Professional Services
    3 = 65000   # Cloud Usage
    4 = 30000   # Support Contracts
    5 = 55000   # Cloud Hosting (COGS)
    6 = 18000   # 3rd Party APIs (COGS)
    7 = 35000   # Direct Labor (COGS)
    8 = 110000  # Eng Salaries (R&D)
    9 = 15000   # Dev Tools (R&D)
    10 = 55000  # Marketing Ads
    11 = 45000  # Sales Commissions
    12 = 20000  # Events & Travel
    13 = 45000  # Admin Salaries
    14 = 18000  # Legal & Audit
    15 = 22000  # Office Lease
    16 = 8000   # Interest Expense
    17 = 25000  # Tax Provision
}

# Regional weights (NA=50%, EMEA=25%, APAC=18%, LATAM=7%)
$regionWeights = @{
    1 = 0.50
    2 = 0.25
    3 = 0.18
    4 = 0.07
}

# Department default mappings for accounts
$accountDeptMapping = @{
    1 = 2; 2 = 2; 3 = 1; 4 = 4 # Revenues -> Sales, CS, Eng
    5 = 1; 6 = 1; 7 = 4        # COGS -> Eng, CS
    8 = 1; 9 = 1               # R&D -> Eng
    10 = 3; 11 = 2; 12 = 3     # S&M -> Mkt, Sales
    13 = 5; 14 = 5; 15 = 6     # G&A -> Finance, Ops
    16 = 5; 17 = 5             # Interest & Tax -> Finance
}

$rand = [System.Random]::new(42)

for ($year = 2023; $year -le 2025; $year++) {
    # Growth Multiplier: 2023 = 1.0, 2024 = 1.22, 2025 = 1.48 (Healthy growing business)
    $yearGrowth = switch ($year) {
        2023 { 1.00 }
        2024 { 1.22 }
        2025 { 1.48 }
    }
    
    for ($month = 1; $month -le 12; $month++) {
        # Seasonality Multiplier (Q4 peak in enterprise sales, Q1 slower)
        $seasonality = switch ($month) {
            { $_ -in 1, 2 } { 0.94 }
            { $_ -in 3, 6, 9 } { 1.05 } # End of quarters
            { $_ -in 11, 12 } { 1.15 }  # Year-end enterprise renewals
            Default { 1.00 }
        }
        
        # Pick the mid-month date key for the monthly aggregate fact
        $factDate = [DateTime]::new($year, $month, 15)
        $dateKey = [int]$factDate.ToString("yyyyMMdd")
        
        foreach ($acc in $accounts) {
            $accId = $acc.Key
            $deptId = $accountDeptMapping[$accId]
            $baseVal = $baseAccountBudgets[$accId] * $yearGrowth * $seasonality
            
            foreach ($reg in $regions) {
                $regId = $reg.Key
                $regWeight = $regionWeights[$regId]
                
                # Department monthly budget for this slice
                $budgetAmount = [Math]::Round($baseVal * $regWeight, 2)
                
                # Actual performance with realistic business variance
                # Revenues fluctuate -5% to +12%; Expenses fluctuate -8% to +10%
                $varianceFactor = if ($acc.Class -eq "Revenue") {
                    1.0 + (($rand.NextDouble() * 0.20) - 0.06)
                } else {
                    1.0 + (($rand.NextDouble() * 0.18) - 0.08)
                }
                
                $actualAmount = [Math]::Round($budgetAmount * $varianceFactor, 2)
                $variance = [Math]::Round($actualAmount - $budgetAmount, 2)
                $variancePct = if ($budgetAmount -gt 0) { [Math]::Round(($variance / $budgetAmount) * 100, 2) } else { 0.0 }
                
                $factId++
                $factFinancials.Add([PSCustomObject]@{
                    FactKey         = $factId
                    DateKey         = $dateKey
                    AccountKey      = $accId
                    DepartmentKey   = $deptId
                    RegionKey       = $regId
                    ActualAmount    = $actualAmount
                    BudgetAmount    = $budgetAmount
                    VarianceAmount  = $variance
                    VariancePercent = $variancePct
                })
                
                # Add to Raw Budgets dump
                $rawBudgets.Add([PSCustomObject]@{
                    BudgetID       = "BGT-$year-$month-$accId-$deptId-$regId"
                    Year           = $year
                    Month          = $month
                    Period         = "$year-" + $month.ToString("00")
                    AccountCode    = $acc.Code
                    DepartmentCode = ($departments | Where-Object { $_.Key -eq $deptId }).Code
                    RegionCode     = $reg.Code
                    BudgetAmount   = $budgetAmount
                })
                
                # Synthesize 2 individual granular raw transaction journal entries
                for ($k = 1; $k -le 2; $k++) {
                    $txId++
                    $txDay = $rand.Next(1, 28)
                    $txDate = [DateTime]::new($year, $month, $txDay)
                    $splitRatio = if ($k -eq 1) { 0.55 } else { 0.45 }
                    $txAmount = [Math]::Round($actualAmount * $splitRatio, 2)
                    $txType = if ($acc.Class -eq "Revenue") { "CREDIT" } else { "DEBIT" }
                    
                    $rawTransactions.Add([PSCustomObject]@{
                        TransactionID   = "TRX-$txId"
                        PostingDate     = $txDate.ToString("yyyy-MM-dd")
                        AccountCode     = $acc.Code
                        AccountName     = $acc.Name
                        DepartmentCode  = ($departments | Where-Object { $_.Key -eq $deptId }).Code
                        RegionCode      = $reg.Code
                        Currency        = "USD"
                        Amount          = $txAmount
                        TransactionType = $txType
                        Description     = "$($acc.Name) - Slice $k ($($reg.Name))"
                    })
                }
            }
        }
    }
}

# -----------------------------------------------------------------------------
# 4. GENERATE CASH FLOW RECORDS & FACT
# -----------------------------------------------------------------------------
Write-Host ">>> Generating Cash Flow Statement Facts..." -ForegroundColor Green

$factCashFlow = [System.Collections.Generic.List[PSCustomObject]]::new()
$rawCashFlow = [System.Collections.Generic.List[PSCustomObject]]::new()
$cfId = 300000

for ($year = 2023; $year -le 2025; $year++) {
    $growth = switch ($year) { 2023 { 1.0 } 2024 { 1.2 } 2025 { 1.45 } }
    for ($month = 1; $month -le 12; $month++) {
        $cfDate = [DateTime]::new($year, $month, 28)
        $dateKey = [int]$cfDate.ToString("yyyyMMdd")
        
        # 1. Operating Cash Flow (Collections from customers vs Payroll & Vendor disbursements)
        $opInflow = [Math]::Round((550000 + ($rand.NextDouble() * 80000)) * $growth, 2)
        $opOutflow = [Math]::Round((380000 + ($rand.NextDouble() * 50000)) * $growth, 2)
        $opNet = [Math]::Round($opInflow - $opOutflow, 2)
        
        # 2. Investing Cash Flow (CapEx, Infrastructure, Servers)
        $invInflow = [Math]::Round(($rand.NextDouble() * 10000), 2)
        $invOutflow = [Math]::Round((45000 + ($rand.NextDouble() * 25000)) * $growth, 2)
        $invNet = [Math]::Round($invInflow - $invOutflow, 2)
        
        # 3. Financing Cash Flow (Loan amortizations, interest, capital)
        $finInflow = if ($month -eq 1 -and $year -eq 2024) { 500000 } else { 0.0 }
        $finOutflow = [Math]::Round((20000 + ($rand.NextDouble() * 5000)), 2)
        $finNet = [Math]::Round($finInflow - $finOutflow, 2)
        
        $categories = @(
            @{ Cat = "Operating Activities"; SubCat = "Customer Receipts & Vendor Payments"; In = $opInflow; Out = $opOutflow; Net = $opNet },
            @{ Cat = "Investing Activities"; SubCat = "Capital Expenditures & Equipment"; In = $invInflow; Out = $invOutflow; Net = $invNet },
            @{ Cat = "Financing Activities"; SubCat = "Debt Service & Capital Structure"; In = $finInflow; Out = $finOutflow; Net = $finNet }
        )
        
        foreach ($c in $categories) {
            $cfId++
            $factCashFlow.Add([PSCustomObject]@{
                CashFlowKey   = $cfId
                DateKey       = $dateKey
                Category      = $c.Cat
                SubCategory   = $c.SubCat
                InflowAmount  = $c.In
                OutflowAmount = $c.Out
                NetCashFlow   = $c.Net
            })
            
            $rawCashFlow.Add([PSCustomObject]@{
                RecordID        = "CF-$cfId"
                Date            = $cfDate.ToString("yyyy-MM-dd")
                Category        = $c.Cat
                SubCategory     = $c.SubCat
                Inflow          = $c.In
                Outflow         = $c.Out
                NetMovement     = $c.Net
            })
        }
    }
}

# -----------------------------------------------------------------------------
# 5. EXPORT PROCESSED STAR SCHEMA CSVs & RAW FILES
# -----------------------------------------------------------------------------
Write-Host ">>> Exporting Star Schema Tables for Power BI / Tableau..." -ForegroundColor Cyan
$factFinancials | Export-Csv -Path "$starDir\Fact_Financials.csv" -NoTypeInformation
$factCashFlow   | Export-Csv -Path "$starDir\Fact_CashFlow.csv" -NoTypeInformation

Write-Host ">>> Exporting Raw ERP / General Ledger Dumps..." -ForegroundColor Cyan
$rawTransactions | Export-Csv -Path "$rawDir\raw_general_ledger.csv" -NoTypeInformation
$rawBudgets      | Export-Csv -Path "$rawDir\raw_budgets.csv" -NoTypeInformation
$rawCashFlow     | Export-Csv -Path "$rawDir\raw_cashflow.csv" -NoTypeInformation

# -----------------------------------------------------------------------------
# 6. RECONCILIATION & VALIDATION AUDIT
# -----------------------------------------------------------------------------
Write-Host "=================================================================" -ForegroundColor Yellow
Write-Host ">>> FINANCIAL RECONCILIATION SUMMARY (3-Year Total 2023-2025)" -ForegroundColor Yellow
Write-Host "=================================================================" -ForegroundColor Yellow

$revKeys = ($accounts | Where-Object { $_.Class -eq "Revenue" }).Key
$cogsKeys = ($accounts | Where-Object { $_.Class -eq "COGS" }).Key
$opexKeys = ($accounts | Where-Object { $_.Class -eq "OPEX" }).Key
$taxKeys = ($accounts | Where-Object { $_.Class -in @("Tax", "Other Expense") }).Key

$totRevActual  = ($factFinancials | Where-Object { $_.AccountKey -in $revKeys } | Measure-Object -Property ActualAmount -Sum).Sum
$totRevBudget  = ($factFinancials | Where-Object { $_.AccountKey -in $revKeys } | Measure-Object -Property BudgetAmount -Sum).Sum
$totCOGSActual = ($factFinancials | Where-Object { $_.AccountKey -in $cogsKeys } | Measure-Object -Property ActualAmount -Sum).Sum
$totOPEXActual = ($factFinancials | Where-Object { $_.AccountKey -in $opexKeys } | Measure-Object -Property ActualAmount -Sum).Sum
$totTaxActual  = ($factFinancials | Where-Object { $_.AccountKey -in $taxKeys } | Measure-Object -Property ActualAmount -Sum).Sum

$grossProfit = $totRevActual - $totCOGSActual
$grossMargin = ($grossProfit / $totRevActual) * 100
$ebit = $grossProfit - $totOPEXActual
$ebitMargin = ($ebit / $totRevActual) * 100
$netIncome = $ebit - $totTaxActual
$netMargin = ($netIncome / $totRevActual) * 100

$revVarPct = (($totRevActual - $totRevBudget) / $totRevBudget) * 100

Write-Host ("Total Actual Revenue   : `${0:N2} (Budget: `${1:N2}, Var: {2:N2}%)" -f $totRevActual, $totRevBudget, $revVarPct)
Write-Host ("Cost of Goods Sold     : `${0:N2}" -f $totCOGSActual)
Write-Host ("Gross Profit           : `${0:N2} (Gross Margin: {1:N2}%)" -f $grossProfit, $grossMargin)
Write-Host ("Operating Expenses     : `${0:N2}" -f $totOPEXActual)
Write-Host ("Operating Profit (EBIT): `${0:N2} (Operating Margin: {1:N2}%)" -f $ebit, $ebitMargin)
Write-Host ("Net Profit             : `${0:N2} (Net Margin: {1:N2}%)" -f $netIncome, $netMargin)
Write-Host ("Total Fact Records     : {0:N0}" -f $factFinancials.Count)
Write-Host ("Total Raw GL Records   : {0:N0}" -f $rawTransactions.Count)
Write-Host "=================================================================" -ForegroundColor Yellow
Write-Host ">>> ETL Pipeline Completed Successfully!" -ForegroundColor Green
