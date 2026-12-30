"""
================================================================================
Financial Performance Dashboard - Python ETL & Data Warehousing Pipeline
Purpose: Ingests raw ERP transactions, budgets, and cash flow data;
         performs data cleaning, validation, normalization;
         builds a Star Schema data model and exports to SQLite & CSV for Power BI/Tableau.
================================================================================
"""

import os
import sqlite3
import pandas as pd
import numpy as np
from datetime import datetime

# ------------------------------------------------------------------------------
# 1. FILE PATH CONFIGURATIONS
# ------------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(BASE_DIR, "data", "raw")
STAR_DIR = os.path.join(BASE_DIR, "data", "processed_star_schema")
DB_PATH = os.path.join(BASE_DIR, "financial_warehouse.db")


def load_raw_data():
    """Load raw operational datasets from CSV."""
    print(">>> [1/5] Ingesting Raw Data Sources...")
    gl_path = os.path.join(RAW_DIR, "raw_general_ledger.csv")
    bgt_path = os.path.join(RAW_DIR, "raw_budgets.csv")
    cf_path = os.path.join(RAW_DIR, "raw_cashflow.csv")

    df_gl = pd.read_csv(gl_path)
    df_bgt = pd.read_csv(bgt_path)
    df_cf = pd.read_csv(cf_path)

    print(f"    - General Ledger Records : {len(df_gl):,}")
    print(f"    - Budget Plan Records    : {len(df_bgt):,}")
    print(f"    - Cash Flow Records      : {len(df_cf):,}")
    return df_gl, df_bgt, df_cf


def validate_and_clean(df_gl, df_bgt):
    """Data cleansing and validation rules."""
    print(">>> [2/5] Cleaning & Validating Accounting Entries...")
    
    # Ensure dates are datetime format
    df_gl["PostingDate"] = pd.to_datetime(df_gl["PostingDate"])
    df_gl["Year"] = df_gl["PostingDate"].dt.year
    df_gl["Month"] = df_gl["PostingDate"].dt.month
    df_gl["DateKey"] = df_gl["PostingDate"].dt.strftime("%Y%m15").astype(int)

    # Clean text columns
    for col in ["AccountCode", "DepartmentCode", "RegionCode"]:
        df_gl[col] = df_gl[col].str.strip()
        df_bgt[col] = df_bgt[col].str.strip()

    # Drop null or duplicate entries if any
    df_gl = df_gl.dropna(subset=["Amount", "AccountCode", "PostingDate"]).drop_duplicates()
    df_bgt = df_bgt.dropna(subset=["BudgetAmount", "AccountCode"]).drop_duplicates()

    return df_gl, df_bgt


def build_star_schema(df_gl, df_bgt, df_cf):
    """Transform cleaned records into Star Schema Fact & Dimension DataFrames."""
    print(">>> [3/5] Transforming into Star Schema Dimensions & Facts...")

    # Load Dimensions
    dim_account = pd.read_csv(os.path.join(STAR_DIR, "Dim_Account.csv"))
    dim_dept = pd.read_csv(os.path.join(STAR_DIR, "Dim_Department.csv"))
    dim_region = pd.read_csv(os.path.join(STAR_DIR, "Dim_Region.csv"))
    dim_date = pd.read_csv(os.path.join(STAR_DIR, "Dim_Date.csv"))

    # Aggregate Actuals by DateKey, Account, Department, Region
    monthly_actuals = (
        df_gl.groupby(["DateKey", "AccountCode", "DepartmentCode", "RegionCode"])["Amount"]
        .sum()
        .reset_index()
        .rename(columns={"Amount": "ActualAmount"})
    )

    # Prepare Budget Key
    df_bgt["DateKey"] = (df_bgt["Year"] * 10000 + df_bgt["Month"] * 100 + 15).astype(int)
    monthly_budgets = df_bgt[["DateKey", "AccountCode", "DepartmentCode", "RegionCode", "BudgetAmount"]]

    # Merge Actuals & Budgets
    fact_merged = pd.merge(
        monthly_actuals,
        monthly_budgets,
        on=["DateKey", "AccountCode", "DepartmentCode", "RegionCode"],
        how="outer"
    ).fillna(0.0)

    # Calculate Variances
    fact_merged["VarianceAmount"] = fact_merged["ActualAmount"] - fact_merged["BudgetAmount"]
    fact_merged["VariancePercent"] = np.where(
        fact_merged["BudgetAmount"] > 0,
        (fact_merged["VarianceAmount"] / fact_merged["BudgetAmount"]) * 100,
        0.0
    ).round(2)

    # Map Surrogate Keys
    fact_merged = fact_merged.merge(dim_account[["AccountKey", "AccountCode"]], on="AccountCode")
    fact_merged = fact_merged.merge(dim_dept[["DepartmentKey", "DepartmentCode"]], on="DepartmentCode")
    fact_merged = fact_merged.merge(dim_region[["RegionKey", "RegionCode"]], on="RegionCode")

    fact_merged["FactKey"] = range(100001, 100001 + len(fact_merged))
    
    fact_financials = fact_merged[[
        "FactKey", "DateKey", "AccountKey", "DepartmentKey", "RegionKey",
        "ActualAmount", "BudgetAmount", "VarianceAmount", "VariancePercent"
    ]]

    # Cash Flow Fact
    df_cf["DateKey"] = pd.to_datetime(df_cf["Date"]).dt.strftime("%Y%m28").astype(int)
    df_cf["CashFlowKey"] = range(300001, 300001 + len(df_cf))
    fact_cashflow = df_cf[[
        "CashFlowKey", "DateKey", "Category", "SubCategory",
        "Inflow", "Outflow", "NetMovement"
    ]].rename(columns={"Inflow": "InflowAmount", "Outflow": "OutflowAmount", "NetMovement": "NetCashFlow"})

    return dim_account, dim_dept, dim_region, dim_date, fact_financials, fact_cashflow


def load_to_sqlite(dim_account, dim_dept, dim_region, dim_date, fact_financials, fact_cashflow):
    """Load dimensional model into SQLite relational database."""
    print(f">>> [4/5] Loading Marts into Relational Database ({DB_PATH})...")
    conn = sqlite3.connect(DB_PATH)

    dim_account.to_sql("Dim_Account", conn, if_exists="replace", index=False)
    dim_dept.to_sql("Dim_Department", conn, if_exists="replace", index=False)
    dim_region.to_sql("Dim_Region", conn, if_exists="replace", index=False)
    dim_date.to_sql("Dim_Date", conn, if_exists="replace", index=False)
    fact_financials.to_sql("Fact_Financials", conn, if_exists="replace", index=False)
    fact_cashflow.to_sql("Fact_CashFlow", conn, if_exists="replace", index=False)

    conn.commit()
    conn.close()
    print("    - Successfully created SQLite schema and indexed tables.")


def generate_executive_audit(fact_financials, dim_account):
    """Compute and display high-level audit summary."""
    print(">>> [5/5] Performing Financial Integrity Audit...")
    merged = fact_financials.merge(dim_account[["AccountKey", "AccountClass"]], on="AccountKey")

    actual_rev = merged[merged["AccountClass"] == "Revenue"]["ActualAmount"].sum()
    budget_rev = merged[merged["AccountClass"] == "Revenue"]["BudgetAmount"].sum()
    actual_cogs = merged[merged["AccountClass"] == "COGS"]["ActualAmount"].sum()
    actual_opex = merged[merged["AccountClass"] == "OPEX"]["ActualAmount"].sum()
    actual_tax = merged[merged["AccountClass"].isin(["Tax", "Other Expense"])]["ActualAmount"].sum()

    gross_profit = actual_rev - actual_cogs
    ebit = gross_profit - actual_opex
    net_profit = ebit - actual_tax

    print("=================================================================")
    print(f"Total Revenue (Actual)  : ${actual_rev:,.2f} (Target: ${budget_rev:,.2f})")
    print(f"Cost of Goods Sold      : ${actual_cogs:,.2f}")
    print(f"Gross Profit            : ${gross_profit:,.2f} ({gross_profit/actual_rev*100:.2f}%)")
    print(f"Operating Expenses      : ${actual_opex:,.2f}")
    print(f"Operating Profit (EBIT) : ${ebit:,.2f} ({ebit/actual_rev*100:.2f}%)")
    print(f"Net Profit              : ${net_profit:,.2f} ({net_profit/actual_rev*100:.2f}%)")
    print("=================================================================")
    print(">>> ETL Pipeline Execution Completed Successfully!")


if __name__ == "__main__":
    df_gl, df_bgt, df_cf = load_raw_data()
    df_gl, df_bgt = validate_and_clean(df_gl, df_bgt)
    dims_facts = build_star_schema(df_gl, df_bgt, df_cf)
    load_to_sqlite(*dims_facts)
    generate_executive_audit(dims_facts[4], dims_facts[0])

