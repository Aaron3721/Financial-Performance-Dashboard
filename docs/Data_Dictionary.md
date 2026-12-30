# Data Dictionary: Financial Performance Data Mart

This data dictionary provides technical and business metadata for all entities in the Star Schema.

---

## 1. Dimension Tables

### `Dim_Date`
Contains the calendar and fiscal dimension for time-series analysis and time intelligence calculations.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `DateKey` | Integer | Primary Key | Surrogate date key formatted as `YYYYMMDD` | `20240115` |
| `Date` | Date | Not Null | Calendar date (`YYYY-MM-DD`) | `2024-01-15` |
| `Year` | Integer | Not Null | 4-digit calendar year | `2024` |
| `Quarter` | Varchar(5) | Not Null | Calendar quarter | `Q1` |
| `QuarterYear` | Varchar(10) | Not Null | Combined quarter and year | `Q1 2024` |
| `MonthNumber` | Integer | Not Null | Month index (1 to 12) | `1` |
| `MonthName` | Varchar(20) | Not Null | Full month name | `January` |
| `MonthYear` | Varchar(10) | Not Null | Short month and year | `Jan 2024` |
| `DayOfMonth` | Integer | Not Null | Day of the month (1 to 31) | `15` |
| `DayOfWeekName` | Varchar(15) | Not Null | Day of week | `Monday` |
| `IsWeekend` | Varchar(3) | Not Null | Flag indicating weekend | `No` |
| `FiscalYear` | Varchar(10) | Not Null | Fiscal year representation | `FY2024` |
| `FiscalQuarter` | Varchar(10) | Not Null | Fiscal quarter | `FQ1` |

---

### `Dim_Account`
Represents the organization's Chart of Accounts (COA) and reporting hierarchies for P&L structure.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `AccountKey` | Integer | Primary Key | Surrogate primary key | `1` |
| `AccountCode` | Varchar(10) | Unique | Standard general ledger account code | `4010` |
| `AccountName` | Varchar(100) | Not Null | Account title | `Enterprise SaaS Subscriptions` |
| `AccountClass` | Varchar(50) | Not Null | High-level accounting classification (`Revenue`, `COGS`, `OPEX`, `Tax`, `Other Expense`) | `Revenue` |
| `AccountCategory` | Varchar(50) | Not Null | Sub-category (`Software`, `Services`, `Infrastructure`, `R&D`, `Sales & Marketing`, `General & Admin`) | `Software` |
| `FinancialStatement` | Varchar(50) | Not Null | Financial statement association (`Income Statement`, `Cash Flow`) | `Income Statement` |
| `ReportHierarchy` | Varchar(50) | Not Null | Structural line item in Income Statement | `1. Operating Revenue` |
| `SortOrder` | Integer | Not Null | Integer to order financial report line items | `10` |

---

### `Dim_Department`
Represents internal cost centers, business units, and organizational owners.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `DepartmentKey` | Integer | Primary Key | Surrogate primary key | `1` |
| `DepartmentCode` | Varchar(10) | Unique | Organizational department code | `D101` |
| `DepartmentName` | Varchar(100) | Not Null | Department name | `Engineering & Product` |
| `DepartmentHead` | Varchar(100) | Not Null | Executive/manager responsible | `Elena Vance` |
| `CostCenterCode` | Varchar(20) | Not Null | Cost center accounting code | `CC-ENG` |

---

### `Dim_Region`
Represents geographic business segments and markets.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `RegionKey` | Integer | Primary Key | Surrogate primary key | `1` |
| `RegionCode` | Varchar(10) | Unique | Geographic segment code | `REG-NA` |
| `RegionName` | Varchar(50) | Not Null | Region name | `North America` |
| `MarketTier` | Varchar(20) | Not Null | Market development classification | `Tier 1` |
| `Country` | Varchar(100) | Not Null | Countries covered | `USA / Canada` |
| `Currency` | Varchar(5) | Not Null | Reporting currency | `USD` |

---

## 2. Fact Tables

### `Fact_Financials`
The central fact table storing monthly actual spending, planned budgets, and computed variances.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `FactKey` | BigInt | Primary Key | Unique surrogate key | `100001` |
| `DateKey` | Integer | Foreign Key $\to$ `Dim_Date` | Date reference (mid-month aggregate) | `20240115` |
| `AccountKey` | Integer | Foreign Key $\to$ `Dim_Account` | Account reference | `1` |
| `DepartmentKey` | Integer | Foreign Key $\to$ `Dim_Department` | Department reference | `2` |
| `RegionKey` | Integer | Foreign Key $\to$ `Dim_Region` | Geographic segment reference | `1` |
| `ActualAmount` | Decimal(15,2)| Not Null | Actual financial transaction total ($) | `205420.50` |
| `BudgetAmount` | Decimal(15,2)| Not Null | Planned budget target ($) | `190000.00` |
| `VarianceAmount` | Decimal(15,2)| Not Null | Dollar difference ($\text{Actual} - \text{Budget}$) | `15420.50` |
| `VariancePercent` | Decimal(7,2) | Not Null | Percentage variance ($(\text{Variance} / \text{Budget}) \times 100$) | `8.12` |

---

### `Fact_CashFlow`
Captures monthly cash movements across operating, investing, and financing activities.

| Column Name | Data Type | Constraint | Description | Example Value |
| :--- | :--- | :--- | :--- | :--- |
| `CashFlowKey` | BigInt | Primary Key | Unique surrogate key | `300001` |
| `DateKey` | Integer | Foreign Key $\to$ `Dim_Date` | End-of-month date reference | `20240128` |
| `Category` | Varchar(50) | Not Null | Cash flow category | `Operating Activities` |
| `SubCategory` | Varchar(100) | Not Null | Granular cash transaction type | `Customer Receipts & Vendor Payments` |
| `InflowAmount` | Decimal(15,2)| Not Null | Cash inflow total ($) | `612000.00` |
| `OutflowAmount` | Decimal(15,2)| Not Null | Cash outflow total ($) | `415000.00` |
| `NetCashFlow` | Decimal(15,2)| Not Null | Net cash delta ($\text{Inflow} - \text{Outflow}$) | `197000.00` |

