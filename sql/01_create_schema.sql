-- ============================================================================
-- Financial Performance Dashboard - Data Warehouse Schema (Star Schema)
-- Engine: ANSI SQL (Compatible with PostgreSQL, MySQL, SQL Server, Snowflake, SQLite)
-- ============================================================================

-- Drop Tables if they exist (Clean rebuild)
DROP TABLE IF EXISTS Fact_Financials;
DROP TABLE IF EXISTS Fact_CashFlow;
DROP TABLE IF EXISTS Dim_Account;
DROP TABLE IF EXISTS Dim_Department;
DROP TABLE IF EXISTS Dim_Region;
DROP TABLE IF EXISTS Dim_Date;

-- ----------------------------------------------------------------------------
-- 1. DIMENSION: Dim_Date
-- ----------------------------------------------------------------------------
CREATE TABLE Dim_Date (
    DateKey         INT PRIMARY KEY,              -- Format: YYYYMMDD (e.g., 20240115)
    Date            DATE NOT NULL,
    Year            INT NOT NULL,
    Quarter         VARCHAR(5) NOT NULL,          -- Q1, Q2, Q3, Q4
    QuarterYear     VARCHAR(10) NOT NULL,         -- Q1 2024
    MonthNumber     INT NOT NULL,                 -- 1 to 12
    MonthName       VARCHAR(20) NOT NULL,         -- January, February...
    MonthYear       VARCHAR(10) NOT NULL,         -- Jan 2024
    DayOfMonth      INT NOT NULL,
    DayOfWeekName   VARCHAR(15) NOT NULL,
    IsWeekend       VARCHAR(3) NOT NULL,          -- 'Yes' / 'No'
    FiscalYear      VARCHAR(10) NOT NULL,         -- FY2024
    FiscalQuarter   VARCHAR(10) NOT NULL          -- FQ1
);

CREATE INDEX idx_dim_date_year_month ON Dim_Date(Year, MonthNumber);

-- ----------------------------------------------------------------------------
-- 2. DIMENSION: Dim_Department (Cost Centers & Business Units)
-- ----------------------------------------------------------------------------
CREATE TABLE Dim_Department (
    DepartmentKey   INT PRIMARY KEY,
    DepartmentCode  VARCHAR(10) NOT NULL UNIQUE,  -- D101, D102...
    DepartmentName  VARCHAR(100) NOT NULL,        -- Engineering, Sales...
    DepartmentHead  VARCHAR(100) NOT NULL,
    CostCenterCode  VARCHAR(20) NOT NULL          -- CC-ENG, CC-SLS...
);

-- ----------------------------------------------------------------------------
-- 3. DIMENSION: Dim_Region (Geographic Segments)
-- ----------------------------------------------------------------------------
CREATE TABLE Dim_Region (
    RegionKey       INT PRIMARY KEY,
    RegionCode      VARCHAR(10) NOT NULL UNIQUE,  -- REG-NA, REG-EMEA...
    RegionName      VARCHAR(50) NOT NULL,         -- North America, EMEA...
    MarketTier      VARCHAR(20) NOT NULL,         -- Tier 1, Tier 2...
    Country         VARCHAR(100) NOT NULL,
    Currency        VARCHAR(5) NOT NULL DEFAULT 'USD'
);

-- ----------------------------------------------------------------------------
-- 4. DIMENSION: Dim_Account (Chart of Accounts & Financial Reporting Hierarchy)
-- ----------------------------------------------------------------------------
CREATE TABLE Dim_Account (
    AccountKey         INT PRIMARY KEY,
    AccountCode        VARCHAR(10) NOT NULL UNIQUE, -- 4010, 5010, 6010...
    AccountName        VARCHAR(100) NOT NULL,
    AccountClass       VARCHAR(50) NOT NULL,        -- Revenue, COGS, OPEX, Tax, Other Expense
    AccountCategory    VARCHAR(50) NOT NULL,        -- Software, Services, Infrastructure, R&D...
    FinancialStatement VARCHAR(50) NOT NULL,        -- Income Statement, Cash Flow
    ReportHierarchy    VARCHAR(50) NOT NULL,        -- 1. Operating Revenue, 2. Cost of Revenue...
    SortOrder          INT NOT NULL
);

CREATE INDEX idx_dim_account_class ON Dim_Account(AccountClass);

-- ----------------------------------------------------------------------------
-- 5. FACT: Fact_Financials (Monthly General Ledger & Budget Facts)
-- ----------------------------------------------------------------------------
CREATE TABLE Fact_Financials (
    FactKey         BIGINT PRIMARY KEY,
    DateKey         INT NOT NULL,
    AccountKey      INT NOT NULL,
    DepartmentKey   INT NOT NULL,
    RegionKey       INT NOT NULL,
    ActualAmount    DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    BudgetAmount    DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    VarianceAmount  DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    VariancePercent DECIMAL(7, 2) NOT NULL DEFAULT 0.00,
    
    CONSTRAINT fk_fact_date FOREIGN KEY (DateKey) REFERENCES Dim_Date(DateKey),
    CONSTRAINT fk_fact_account FOREIGN KEY (AccountKey) REFERENCES Dim_Account(AccountKey),
    CONSTRAINT fk_fact_department FOREIGN KEY (DepartmentKey) REFERENCES Dim_Department(DepartmentKey),
    CONSTRAINT fk_fact_region FOREIGN KEY (RegionKey) REFERENCES Dim_Region(RegionKey)
);

CREATE INDEX idx_fact_date ON Fact_Financials(DateKey);
CREATE INDEX idx_fact_account ON Fact_Financials(AccountKey);
CREATE INDEX idx_fact_dept ON Fact_Financials(DepartmentKey);
CREATE INDEX idx_fact_region ON Fact_Financials(RegionKey);

-- ----------------------------------------------------------------------------
-- 6. FACT: Fact_CashFlow (Monthly Cash Movements)
-- ----------------------------------------------------------------------------
CREATE TABLE Fact_CashFlow (
    CashFlowKey     BIGINT PRIMARY KEY,
    DateKey         INT NOT NULL,
    Category        VARCHAR(50) NOT NULL,         -- Operating, Investing, Financing
    SubCategory     VARCHAR(100) NOT NULL,
    InflowAmount    DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    OutflowAmount   DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    NetCashFlow     DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    
    CONSTRAINT fk_cashflow_date FOREIGN KEY (DateKey) REFERENCES Dim_Date(DateKey)
);

CREATE INDEX idx_cashflow_date ON Fact_CashFlow(DateKey);

