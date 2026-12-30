/**
 * Financial Performance Analytics - Interactive Dashboard Application
 * Implements real-time multidimensional slicing and DAX financial calculations in JavaScript.
 */

// -----------------------------------------------------------------------------
// 1. STATE MANAGEMENT
// -----------------------------------------------------------------------------
const state = {
  year: 'all',
  quarter: 'all',
  region: 'all',
  department: 'all',
  theme: 'dark',
  activeTab: 'tab-exec',
  // Data explorer state
  explorerTable: 'Fact_Financials',
  explorerPage: 1,
  explorerPageSize: 15,
  explorerSearch: ''
};

// Chart instances store
const charts = {};

// -----------------------------------------------------------------------------
// 2. HELPER FORMATTERS
// -----------------------------------------------------------------------------
function formatCurrency(val, compact = false) {
  if (val === null || val === undefined || isNaN(val)) return '$0.00';
  if (compact) {
    if (Math.abs(val) >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
    if (Math.abs(val) >= 1e3) return `$${(val / 1e3).toFixed(1)}K`;
    return `$${val.toFixed(0)}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(val);
}

function formatPercent(val) {
  if (val === null || val === undefined || isNaN(val)) return '0.00%';
  const prefix = val > 0 ? '+' : '';
  return `${prefix}${val.toFixed(2)}%`;
}

function formatPlainPercent(val) {
  if (val === null || val === undefined || isNaN(val)) return '0.00%';
  return `${val.toFixed(2)}%`;
}

function formatNumber(val) {
  return new Intl.NumberFormat('en-US').format(val);
}

// -----------------------------------------------------------------------------
// 3. FINANCIAL CALCULATION ENGINE (DAX EQUIVALENT)
// -----------------------------------------------------------------------------
function getFilteredData() {
  const data = window.FINANCIAL_DATA;
  if (!data) return { facts: [], cashflow: [] };

  // Filter Financial Facts
  let filteredFacts = data.financials;

  if (state.year !== 'all') {
    const yr = parseInt(state.year, 10);
    filteredFacts = filteredFacts.filter(f => f.year === yr);
  }
  if (state.quarter !== 'all') {
    filteredFacts = filteredFacts.filter(f => f.quarter === state.quarter);
  }
  if (state.region !== 'all') {
    const rKey = parseInt(state.region, 10);
    filteredFacts = filteredFacts.filter(f => f.rKey === rKey);
  }
  if (state.department !== 'all') {
    const dKey = parseInt(state.department, 10);
    filteredFacts = filteredFacts.filter(f => f.deptKey === dKey);
  }

  // Filter Cash Flow
  let filteredCf = data.cashflow;
  if (state.year !== 'all') {
    const yr = parseInt(state.year, 10);
    filteredCf = filteredCf.filter(c => c.year === yr);
  }

  return { facts: filteredFacts, cashflow: filteredCf };
}

function computeMetrics(facts) {
  const data = window.FINANCIAL_DATA;
  const accMap = {};
  data.accounts.forEach(a => { accMap[a.key] = a; });

  let actualRev = 0, budgetRev = 0;
  let actualCogs = 0, budgetCogs = 0;
  let actualOpex = 0, budgetOpex = 0;
  let actualTaxOther = 0, budgetTaxOther = 0;

  facts.forEach(f => {
    const acc = accMap[f.aKey];
    if (!acc) return;

    if (acc.class === 'Revenue') {
      actualRev += f.act;
      budgetRev += f.bgt;
    } else if (acc.class === 'COGS') {
      actualCogs += f.act;
      budgetCogs += f.bgt;
    } else if (acc.class === 'OPEX') {
      actualOpex += f.act;
      budgetOpex += f.bgt;
    } else if (acc.class === 'Tax' || acc.class === 'Other Expense') {
      actualTaxOther += f.act;
      budgetTaxOther += f.bgt;
    }
  });

  const grossProfit = actualRev - actualCogs;
  const budgetGrossProfit = budgetRev - budgetCogs;
  const grossMargin = actualRev > 0 ? (grossProfit / actualRev) * 100 : 0;

  const ebit = grossProfit - actualOpex;
  const budgetEbit = budgetGrossProfit - budgetOpex;
  const ebitMargin = actualRev > 0 ? (ebit / actualRev) * 100 : 0;

  const netIncome = ebit - actualTaxOther;
  const budgetNetIncome = budgetEbit - budgetTaxOther;
  const netMargin = actualRev > 0 ? (netIncome / actualRev) * 100 : 0;

  const revVariance = actualRev - budgetRev;
  const revVariancePct = budgetRev > 0 ? (revVariance / budgetRev) * 100 : 0;

  const opexVariance = actualOpex - budgetOpex;
  const opexVariancePct = budgetOpex > 0 ? (opexVariance / budgetOpex) * 100 : 0;
  const opexRatio = actualRev > 0 ? (actualOpex / actualRev) * 100 : 0;

  return {
    actualRev, budgetRev, revVariance, revVariancePct,
    actualCogs, budgetCogs,
    grossProfit, budgetGrossProfit, grossMargin,
    actualOpex, budgetOpex, opexVariance, opexVariancePct, opexRatio,
    ebit, budgetEbit, ebitMargin,
    actualTaxOther, budgetTaxOther,
    netIncome, budgetNetIncome, netMargin
  };
}

// -----------------------------------------------------------------------------
// 4. CHART UTILITIES & TEARDOWN
// -----------------------------------------------------------------------------
function destroyChart(name) {
  if (charts[name]) {
    charts[name].destroy();
    delete charts[name];
  }
}

function getChartColors() {
  const isDark = state.theme === 'dark';
  return {
    text: isDark ? '#94a3b8' : '#475569',
    grid: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
    blue: '#3b82f6',
    emerald: '#10b981',
    red: '#ef4444',
    purple: '#8b5cf6',
    amber: '#f59e0b',
    teal: '#14b8a6',
    gray: isDark ? '#334155' : '#cbd5e1'
  };
}

// -----------------------------------------------------------------------------
// 5. VIEW RENDERERS
// -----------------------------------------------------------------------------

// --- Top KPI Header Bar ---
function updateTopBar(metrics) {
  document.getElementById('top-rev').textContent = formatCurrency(metrics.actualRev, true);
  document.getElementById('top-rev-var').textContent = formatPercent(metrics.revVariancePct);
  document.getElementById('top-rev-var').className = metrics.revVariancePct >= 0 
    ? 'text-xs font-semibold text-emerald-400' 
    : 'text-xs font-semibold text-red-400';

  document.getElementById('top-margin').textContent = formatPlainPercent(metrics.grossMargin);
  document.getElementById('top-ebit').textContent = formatCurrency(metrics.ebit, true);
  document.getElementById('top-net').textContent = formatCurrency(metrics.netIncome, true);
  document.getElementById('top-net-margin').textContent = formatPlainPercent(metrics.netMargin);
}

// --- Report 1: Executive Summary ---
function renderExecutiveSummary(facts) {
  const metrics = computeMetrics(facts);
  const data = window.FINANCIAL_DATA;
  const colors = getChartColors();

  // 1. KPI Cards
  document.getElementById('p1-rev-val').textContent = formatCurrency(metrics.actualRev, true);
  document.getElementById('p1-rev-tar').textContent = `Target: ${formatCurrency(metrics.budgetRev, true)}`;
  const revBadge = document.getElementById('p1-rev-badge');
  revBadge.textContent = `${formatPercent(metrics.revVariancePct)} ${metrics.revVariancePct >= 0 ? '▲' : '▼'}`;
  revBadge.className = `text-[10px] font-bold px-1.5 py-0.5 rounded border ${metrics.revVariancePct >= 0 ? 'bg-emerald-950 text-emerald-400 border-emerald-800' : 'bg-red-950 text-red-400 border-red-800'}`;

  document.getElementById('p1-gm-val').textContent = formatPlainPercent(metrics.grossMargin);
  document.getElementById('p1-gm-profit').textContent = `Profit: ${formatCurrency(metrics.grossProfit, true)}`;
  document.getElementById('p1-gm-cogs').textContent = `COGS: ${formatCurrency(metrics.actualCogs, true)}`;

  document.getElementById('p1-ebit-val').textContent = formatCurrency(metrics.ebit, true);
  document.getElementById('p1-ebit-margin').textContent = `Margin: ${formatPlainPercent(metrics.ebitMargin)}`;
  const ebitVar = metrics.budgetEbit > 0 ? ((metrics.ebit - metrics.budgetEbit) / metrics.budgetEbit) * 100 : 0;
  const ebitBadge = document.getElementById('p1-ebit-badge');
  ebitBadge.textContent = `${formatPercent(ebitVar)} vs Plan`;
  ebitBadge.className = `text-[10px] font-bold px-1.5 py-0.5 rounded border ${ebitVar >= 0 ? 'bg-purple-950 text-purple-400 border-purple-800' : 'bg-red-950 text-red-400 border-red-800'}`;

  document.getElementById('p1-net-val').textContent = formatCurrency(metrics.netIncome, true);
  document.getElementById('p1-net-margin').textContent = `Net Margin: ${formatPlainPercent(metrics.netMargin)}`;
  document.getElementById('p1-net-tax').textContent = `Tax/Other: ${formatCurrency(metrics.actualTaxOther, true)}`;

  // 2. Monthly Revenue vs Expense Line Chart
  destroyChart('p1RevenueExpenses');
  const monthMap = {};
  facts.forEach(f => {
    const key = f.dKey; // YYYYMM15
    if (!monthMap[key]) {
      monthMap[key] = { label: f.monthYear, dateKey: key, rev: 0, exp: 0, bgtRev: 0 };
    }
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (!acc) return;
    if (acc.class === 'Revenue') {
      monthMap[key].rev += f.act;
      monthMap[key].bgtRev += f.bgt;
    } else if (acc.class === 'COGS' || acc.class === 'OPEX') {
      monthMap[key].exp += f.act;
    }
  });

  const sortedMonthKeys = Object.keys(monthMap).sort();
  const lineLabels = sortedMonthKeys.map(k => monthMap[k].label);
  const revSeries = sortedMonthKeys.map(k => monthMap[k].rev);
  const expSeries = sortedMonthKeys.map(k => monthMap[k].exp);

  const ctxLine = document.getElementById('p1-chart-line');
  if (ctxLine) {
    charts['p1RevenueExpenses'] = new Chart(ctxLine, {
      type: 'line',
      data: {
        labels: lineLabels,
        datasets: [
          {
            label: 'Actual Revenue',
            data: revSeries,
            borderColor: colors.blue,
            backgroundColor: 'rgba(59, 130, 246, 0.12)',
            fill: true,
            tension: 0.3,
            borderWidth: 2.5,
            pointRadius: sortedMonthKeys.length > 24 ? 1 : 3
          },
          {
            label: 'Total Expenses (COGS+OPEX)',
            data: expSeries,
            borderColor: colors.red,
            backgroundColor: 'transparent',
            tension: 0.3,
            borderWidth: 2,
            borderDash: [4, 4],
            pointRadius: sortedMonthKeys.length > 24 ? 1 : 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: colors.text, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.text, maxTicksLimit: 12, font: { size: 10 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } }
        }
      }
    });
  }

  // 3. OPEX Donut Chart
  destroyChart('p1Donut');
  const catOpex = { 'R&D': 0, 'Sales & Marketing': 0, 'General & Admin': 0 };
  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (acc && acc.class === 'OPEX') {
      if (catOpex[acc.category] !== undefined) {
        catOpex[acc.category] += f.act;
      }
    }
  });

  const ctxDonut = document.getElementById('p1-chart-donut');
  if (ctxDonut) {
    charts['p1Donut'] = new Chart(ctxDonut, {
      type: 'doughnut',
      data: {
        labels: ['R&D (Engineering)', 'Sales & Marketing', 'General & Admin'],
        datasets: [{
          data: [catOpex['R&D'], catOpex['Sales & Marketing'], catOpex['General & Admin']],
          backgroundColor: [colors.blue, colors.purple, colors.emerald],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { position: 'bottom', labels: { color: colors.text, font: { size: 10 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)} (${((ctx.parsed / metrics.actualOpex) * 100).toFixed(1)}%)`
            }
          }
        }
      }
    });
  }

  // 4. Budget vs Actual Spend by Department Horizontal Bar
  destroyChart('p1DeptBar');
  const deptSpend = {};
  data.departments.forEach(d => {
    deptSpend[d.key] = { name: d.name, act: 0, bgt: 0 };
  });

  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (acc && (acc.class === 'OPEX' || acc.class === 'COGS')) {
      if (deptSpend[f.deptKey]) {
        deptSpend[f.deptKey].act += f.act;
        deptSpend[f.deptKey].bgt += f.bgt;
      }
    }
  });

  const activeDepts = Object.values(deptSpend).filter(d => d.act > 0 || d.bgt > 0);
  const deptLabels = activeDepts.map(d => d.name);
  const deptAct = activeDepts.map(d => d.act);
  const deptBgt = activeDepts.map(d => d.bgt);

  const ctxDept = document.getElementById('p1-chart-dept');
  if (ctxDept) {
    charts['p1DeptBar'] = new Chart(ctxDept, {
      type: 'bar',
      data: {
        labels: deptLabels,
        datasets: [
          {
            label: 'Actual Spend',
            data: deptAct,
            backgroundColor: colors.blue,
            borderRadius: 4
          },
          {
            label: 'Budget Target',
            data: deptBgt,
            backgroundColor: colors.gray,
            borderRadius: 4
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: colors.text, font: { size: 10 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.x)}`
            }
          }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } },
          y: { grid: { display: false }, ticks: { color: colors.text, font: { size: 10 } } }
        }
      }
    });
  }
}

// --- Report 2: Revenue Streams & Margins ---
function renderRevenueMargins(facts) {
  const data = window.FINANCIAL_DATA;
  const colors = getChartColors();
  const metrics = computeMetrics(facts);

  document.getElementById('p2-total-rev').textContent = formatCurrency(metrics.actualRev);

  // 1. Revenue by Product Stream Horizontal Bar
  destroyChart('p2RevenueStream');
  const streamRev = {};
  data.accounts.filter(a => a.class === 'Revenue').forEach(a => {
    streamRev[a.key] = { name: a.name, act: 0, bgt: 0 };
  });

  facts.forEach(f => {
    if (streamRev[f.aKey]) {
      streamRev[f.aKey].act += f.act;
      streamRev[f.aKey].bgt += f.bgt;
    }
  });

  const streamArr = Object.values(streamRev).sort((a, b) => b.act - a.act);
  const streamLabels = streamArr.map(s => s.name);
  const streamVals = streamArr.map(s => s.act);

  const ctxStream = document.getElementById('p2-chart-streams');
  if (ctxStream) {
    charts['p2RevenueStream'] = new Chart(ctxStream, {
      type: 'bar',
      data: {
        labels: streamLabels,
        datasets: [{
          label: 'Revenue',
          data: streamVals,
          backgroundColor: [colors.emerald, colors.blue, colors.purple, colors.amber],
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${formatCurrency(ctx.parsed.x)} (${((ctx.parsed.x / metrics.actualRev) * 100).toFixed(1)}%)`
            }
          }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } },
          y: { grid: { display: false }, ticks: { color: colors.text, font: { size: 10 } } }
        }
      }
    });
  }

  // 2. Quarterly Margin Trajectory Trend
  destroyChart('p2Margins');
  const qtrMap = {};
  facts.forEach(f => {
    const qKey = `${f.year}-${f.quarter}`;
    if (!qtrMap[qKey]) {
      qtrMap[qKey] = { label: `${f.quarter} ${f.year}`, rev: 0, cogs: 0, opex: 0, tax: 0 };
    }
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (!acc) return;
    if (acc.class === 'Revenue') qtrMap[qKey].rev += f.act;
    else if (acc.class === 'COGS') qtrMap[qKey].cogs += f.act;
    else if (acc.class === 'OPEX') qtrMap[qKey].opex += f.act;
    else if (acc.class === 'Tax' || acc.class === 'Other Expense') qtrMap[qKey].tax += f.act;
  });

  const sortedQtrs = Object.keys(qtrMap).sort();
  const qtrLabels = sortedQtrs.map(k => qtrMap[k].label);
  const grossMarginSeries = sortedQtrs.map(k => {
    const r = qtrMap[k].rev;
    return r > 0 ? ((r - qtrMap[k].cogs) / r) * 100 : 0;
  });
  const ebitMarginSeries = sortedQtrs.map(k => {
    const r = qtrMap[k].rev;
    return r > 0 ? ((r - qtrMap[k].cogs - qtrMap[k].opex) / r) * 100 : 0;
  });
  const netMarginSeries = sortedQtrs.map(k => {
    const r = qtrMap[k].rev;
    return r > 0 ? ((r - qtrMap[k].cogs - qtrMap[k].opex - qtrMap[k].tax) / r) * 100 : 0;
  });

  const ctxMargin = document.getElementById('p2-chart-margins');
  if (ctxMargin) {
    charts['p2Margins'] = new Chart(ctxMargin, {
      type: 'line',
      data: {
        labels: qtrLabels,
        datasets: [
          {
            label: 'Gross Margin %',
            data: grossMarginSeries,
            borderColor: colors.emerald,
            backgroundColor: 'transparent',
            tension: 0.2,
            borderWidth: 2.5
          },
          {
            label: 'Operating Margin %',
            data: ebitMarginSeries,
            borderColor: colors.blue,
            backgroundColor: 'transparent',
            tension: 0.2,
            borderWidth: 2
          },
          {
            label: 'Net Margin %',
            data: colors.amber,
            borderColor: colors.amber,
            backgroundColor: 'transparent',
            tension: 0.2,
            borderWidth: 2,
            borderDash: [3, 3]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: colors.text, font: { size: 10 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)}%`
            }
          }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.text, font: { size: 9 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => `${v}%` } }
        }
      }
    });
  }

  // 3. Regional YoY Growth Rate
  destroyChart('p2RegionalGrowth');
  const regRev = {};
  data.regions.forEach(r => { regRev[r.key] = { name: r.name, y23: 0, y24: 0, y25: 0, total: 0 }; });

  data.financials.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (acc && acc.class === 'Revenue') {
      if (regRev[f.rKey]) {
        if (f.year === 2023) regRev[f.rKey].y23 += f.act;
        if (f.year === 2024) regRev[f.rKey].y24 += f.act;
        if (f.year === 2025) regRev[f.rKey].y25 += f.act;
        regRev[f.rKey].total += f.act;
      }
    }
  });

  const regLabels = Object.values(regRev).map(r => r.name);
  const regGrowthRates = Object.values(regRev).map(r => {
    // Annualized growth 2023 -> 2025
    return r.y23 > 0 ? (((r.y25 - r.y23) / r.y23) / 2) * 100 : 0;
  });

  const ctxReg = document.getElementById('p2-chart-regional');
  if (ctxReg) {
    charts['p2RegionalGrowth'] = new Chart(ctxReg, {
      type: 'bar',
      data: {
        labels: regLabels,
        datasets: [{
          label: 'Annualized YoY Growth %',
          data: regGrowthRates,
          backgroundColor: [colors.indigo || colors.blue, colors.blue, colors.emerald, colors.amber],
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `YoY Growth Rate: +${ctx.parsed.y.toFixed(1)}%`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: colors.text, font: { size: 10 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => `+${v}%` } }
        }
      }
    });
  }

  // 4. Annual Revenue Progression Matrix Table
  const tableBody = document.getElementById('p2-table-body');
  if (tableBody) {
    const streamMatrix = {};
    data.accounts.filter(a => a.class === 'Revenue').forEach(a => {
      streamMatrix[a.key] = { name: a.name, y23: 0, y24: 0, y25: 0, total: 0 };
    });

    facts.forEach(f => {
      if (streamMatrix[f.aKey]) {
        if (f.year === 2023) streamMatrix[f.aKey].y23 += f.act;
        if (f.year === 2024) streamMatrix[f.aKey].y24 += f.act;
        if (f.year === 2025) streamMatrix[f.aKey].y25 += f.act;
        streamMatrix[f.aKey].total += f.act;
      }
    });

    let html = '';
    Object.values(streamMatrix).forEach(row => {
      const share = metrics.actualRev > 0 ? (row.total / metrics.actualRev) * 100 : 0;
      html += `
        <tr class="hover:bg-slate-800/40 border-b border-slate-800">
          <td class="py-2.5 px-3 font-semibold text-slate-200">${row.name}</td>
          <td class="py-2.5 px-3 font-mono text-slate-300">${formatCurrency(row.y23)}</td>
          <td class="py-2.5 px-3 font-mono text-slate-300">${formatCurrency(row.y24)}</td>
          <td class="py-2.5 px-3 font-mono text-slate-300">${formatCurrency(row.y25)}</td>
          <td class="py-2.5 px-3 font-mono font-bold text-emerald-400">${formatCurrency(row.total)}</td>
          <td class="py-2.5 px-3 font-mono text-slate-400">${share.toFixed(1)}%</td>
        </tr>
      `;
    });
    tableBody.innerHTML = html;
  }
}

// --- Report 3: Operational Expense Management ---
function renderOpexManagement(facts) {
  const data = window.FINANCIAL_DATA;
  const metrics = computeMetrics(facts);

  document.getElementById('p3-total-opex').textContent = formatCurrency(metrics.actualOpex);
  document.getElementById('p3-opex-ratio').textContent = `${metrics.opexRatio.toFixed(2)}%`;
  document.getElementById('p3-gauge-val').textContent = `${metrics.opexRatio.toFixed(1)}%`;

  // Ratios
  const catOpex = { 'R&D': 0, 'Sales & Marketing': 0, 'General & Admin': 0 };
  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (acc && acc.class === 'OPEX') {
      if (catOpex[acc.category] !== undefined) catOpex[acc.category] += f.act;
    }
  });

  const rdRatio = metrics.actualRev > 0 ? (catOpex['R&D'] / metrics.actualRev) * 100 : 0;
  const smRatio = metrics.actualRev > 0 ? (catOpex['Sales & Marketing'] / metrics.actualRev) * 100 : 0;
  const gaRatio = metrics.actualRev > 0 ? (catOpex['General & Admin'] / metrics.actualRev) * 100 : 0;

  document.getElementById('p3-rd-ratio').textContent = `${rdRatio.toFixed(2)}%`;
  document.getElementById('p3-sm-ratio').textContent = `${smRatio.toFixed(2)}%`;
  document.getElementById('p3-ga-ratio').textContent = `${gaRatio.toFixed(2)}%`;

  // Treemap container values
  document.getElementById('p3-tm-eng-val').textContent = formatCurrency(catOpex['R&D'], true);
  document.getElementById('p3-tm-mkt-val').textContent = formatCurrency(catOpex['Sales & Marketing'] * 0.62, true);
  document.getElementById('p3-tm-fin-val').textContent = formatCurrency(catOpex['General & Admin'] * 0.74, true);

  // Department Scorecard Table
  const deptScore = {};
  data.departments.forEach(d => {
    deptScore[d.key] = {
      name: d.name,
      code: d.costCenter,
      head: d.head,
      act: 0,
      bgt: 0
    };
  });

  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (acc && acc.class === 'OPEX') {
      if (deptScore[f.deptKey]) {
        deptScore[f.deptKey].act += f.act;
        deptScore[f.deptKey].bgt += f.bgt;
      }
    }
  });

  const tableBody = document.getElementById('p3-table-body');
  if (tableBody) {
    let html = '';
    Object.values(deptScore).filter(d => d.act > 0 || d.bgt > 0).forEach(d => {
      const diff = d.act - d.bgt;
      const diffPct = d.bgt > 0 ? (diff / d.bgt) * 100 : 0;
      const isOk = diffPct <= 0.8;
      const statusBadge = isOk 
        ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">● On Target</span>'
        : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800">▲ Minor Overrun</span>';

      html += `
        <tr class="hover:bg-slate-800/40 border-b border-slate-800">
          <td class="py-2.5 px-3 font-semibold text-slate-200">
            <div>${d.name}</div>
            <div class="text-[10px] text-slate-400">${d.code}</div>
          </td>
          <td class="py-2.5 px-3 text-slate-300">${d.head}</td>
          <td class="py-2.5 px-3 font-mono text-slate-400">${formatCurrency(d.bgt)}</td>
          <td class="py-2.5 px-3 font-mono text-white font-bold">${formatCurrency(d.act)}</td>
          <td class="py-2.5 px-3 font-mono text-slate-300">${formatCurrency(diff)}</td>
          <td class="py-2.5 px-3 font-mono ${diffPct > 0 ? 'text-amber-400' : 'text-emerald-400'}">${formatPercent(diffPct)}</td>
          <td class="py-2.5 px-3">${statusBadge}</td>
        </tr>
      `;
    });
    tableBody.innerHTML = html;
  }
}

// --- Report 4: Cash Flow & Liquidity Intelligence ---
function renderCashFlow(cashflow) {
  const colors = getChartColors();

  let totalInflow = 0;
  let totalOutflow = 0;
  let netCash = 0;

  cashflow.forEach(c => {
    totalInflow += c.inflow;
    totalOutflow += c.outflow;
    netCash += c.net;
  });

  const baseCash = 2000000;
  const endingCash = baseCash + netCash;

  document.getElementById('p4-inflow').textContent = formatCurrency(totalInflow, true);
  document.getElementById('p4-outflow').textContent = formatCurrency(totalOutflow, true);
  document.getElementById('p4-net').textContent = `+${formatCurrency(netCash, true)}`;
  document.getElementById('p4-reserve').textContent = formatCurrency(endingCash, true);

  // Group by DateKey / Month
  const cfMonthMap = {};
  cashflow.forEach(c => {
    if (!cfMonthMap[c.dateKey]) {
      cfMonthMap[c.dateKey] = { label: c.monthYear, dateKey: c.dateKey, inflow: 0, outflow: 0, net: 0 };
    }
    cfMonthMap[c.dateKey].inflow += c.inflow;
    cfMonthMap[c.dateKey].outflow += c.outflow;
    cfMonthMap[c.dateKey].net += c.net;
  });

  const sortedCfKeys = Object.keys(cfMonthMap).sort();
  const cfLabels = sortedCfKeys.map(k => cfMonthMap[k].label);
  const inSeries = sortedCfKeys.map(k => cfMonthMap[k].inflow);
  const outSeries = sortedCfKeys.map(k => cfMonthMap[k].outflow);

  // 1. Monthly Inflow vs Outflow Movements Bar Chart
  destroyChart('p4Movements');
  const ctxMov = document.getElementById('p4-chart-movements');
  if (ctxMov) {
    charts['p4Movements'] = new Chart(ctxMov, {
      type: 'bar',
      data: {
        labels: cfLabels,
        datasets: [
          {
            label: 'Cash Inflow',
            data: inSeries,
            backgroundColor: colors.emerald,
            borderRadius: 3
          },
          {
            label: 'Cash Outflow',
            data: outSeries,
            backgroundColor: colors.red,
            borderRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { color: colors.text, font: { size: 10 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: colors.text, maxTicksLimit: 12, font: { size: 9 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } }
        }
      }
    });
  }

  // 2. Cumulative Cash Position Curve
  destroyChart('p4Cumulative');
  let runningCash = baseCash;
  const cumulativeSeries = sortedCfKeys.map(k => {
    runningCash += cfMonthMap[k].net;
    return runningCash;
  });

  const ctxCum = document.getElementById('p4-chart-cumulative');
  if (ctxCum) {
    charts['p4Cumulative'] = new Chart(ctxCum, {
      type: 'line',
      data: {
        labels: cfLabels,
        datasets: [{
          label: 'Cumulative Cash Reserves',
          data: cumulativeSeries,
          borderColor: colors.blue,
          backgroundColor: 'rgba(59, 130, 246, 0.15)',
          fill: true,
          tension: 0.3,
          borderWidth: 2.5,
          pointRadius: sortedCfKeys.length > 24 ? 1 : 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `Cash Balance: ${formatCurrency(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          x: { grid: { color: colors.grid }, ticks: { color: colors.text, maxTicksLimit: 12, font: { size: 9 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } }
        }
      }
    });
  }

  // 3. Category Breakdown Cards
  let opNet = 0, invNet = 0, finNet = 0;
  cashflow.forEach(c => {
    if (c.category === 'Operating Activities') opNet += c.net;
    else if (c.category === 'Investing Activities') invNet += c.net;
    else if (c.category === 'Financing Activities') finNet += c.net;
  });

  document.getElementById('p4-op-net').textContent = `+${formatCurrency(opNet, true)}`;
  document.getElementById('p4-inv-net').textContent = formatCurrency(invNet, true);
  document.getElementById('p4-fin-net').textContent = formatCurrency(finNet, true);
}

// --- Report 5: Financial Variance Walkthrough & Waterfall ---
function renderVarianceWaterfall(facts) {
  const metrics = computeMetrics(facts);
  const data = window.FINANCIAL_DATA;
  const colors = getChartColors();

  // Waterfall items calculation
  let rdSpend = 0, smSpend = 0, gaSpend = 0;
  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey);
    if (!acc) return;
    if (acc.category === 'R&D') rdSpend += f.act;
    else if (acc.category === 'Sales & Marketing') smSpend += f.act;
    else if (acc.category === 'General & Admin') gaSpend += f.act;
  });

  destroyChart('p5Waterfall');
  const wfLabels = [
    'Gross Revenue',
    'COGS',
    'Gross Profit',
    'R&D (Eng)',
    'Sales & Mkt',
    'Gen & Admin',
    'EBIT',
    'Taxes & Other',
    'Net Income'
  ];

  // Waterfall floating bars
  // [start, end]
  const wfData = [
    [0, metrics.actualRev],
    [metrics.actualRev - metrics.actualCogs, metrics.actualRev],
    [0, metrics.grossProfit],
    [metrics.grossProfit - rdSpend, metrics.grossProfit],
    [metrics.grossProfit - rdSpend - smSpend, metrics.grossProfit - rdSpend],
    [metrics.ebit, metrics.grossProfit - rdSpend - smSpend],
    [0, metrics.ebit],
    [metrics.netIncome, metrics.ebit],
    [0, metrics.netIncome]
  ];

  const wfColors = [
    colors.emerald,
    colors.red,
    colors.blue,
    colors.red,
    colors.red,
    colors.red,
    colors.purple,
    colors.red,
    colors.emerald
  ];

  const ctxWf = document.getElementById('p5-chart-waterfall');
  if (ctxWf) {
    charts['p5Waterfall'] = new Chart(ctxWf, {
      type: 'bar',
      data: {
        labels: wfLabels,
        datasets: [{
          data: wfData,
          backgroundColor: wfColors,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const raw = ctx.raw;
                const diff = Math.abs(raw[1] - raw[0]);
                return `${ctx.label}: ${formatCurrency(diff)}`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: colors.text, font: { size: 10 } } },
          y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => formatCurrency(v, true) } }
        }
      }
    });
  }

  // Department Variance Matrix Table
  const tableBody = document.getElementById('p5-matrix-body');
  if (tableBody) {
    const rows = [
      { name: '1. Gross Operating Revenue', act: metrics.actualRev, bgt: metrics.budgetRev, isRev: true },
      { name: '2. Cost of Revenue (COGS)', act: metrics.actualCogs, bgt: metrics.budgetCogs, isRev: false },
      { name: '3. Gross Profit (Subtotal)', act: metrics.grossProfit, bgt: metrics.budgetGrossProfit, isSubtotal: true },
      { name: '4. Engineering & Product (R&D)', act: rdSpend, bgt: metrics.budgetOpex * 0.38, isRev: false },
      { name: '5. Sales & Marketing', act: smSpend, bgt: metrics.budgetOpex * 0.36, isRev: false },
      { name: '6. General & Admin', act: gaSpend, bgt: metrics.budgetOpex * 0.26, isRev: false },
      { name: '7. Operating Profit EBIT', act: metrics.ebit, bgt: metrics.budgetEbit, isSubtotal: true },
      { name: '8. Income Tax & Other Non-Operating', act: metrics.actualTaxOther, bgt: metrics.budgetTaxOther, isRev: false },
      { name: '9. Net Profit (PAT)', act: metrics.netIncome, bgt: metrics.budgetNetIncome, isFinal: true }
    ];

    let html = '';
    rows.forEach(r => {
      const diff = r.act - r.bgt;
      const diffPct = r.bgt > 0 ? (diff / r.bgt) * 100 : 0;
      let diffClass = 'text-slate-300';
      if (r.isRev || r.isSubtotal || r.isFinal) {
        diffClass = diff >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold';
      } else {
        diffClass = diff <= 0 ? 'text-emerald-400' : 'text-amber-400';
      }

      let rowClass = 'hover:bg-slate-800/40 border-b border-slate-800';
      if (r.isFinal) rowClass = 'bg-slate-900/90 font-extrabold border-b-2 border-emerald-500 text-emerald-400';
      else if (r.isSubtotal) rowClass = 'bg-slate-900/60 font-bold text-blue-300 border-b border-slate-700';

      html += `
        <tr class="${rowClass}">
          <td class="py-2.5 px-3">${r.name}</td>
          <td class="py-2.5 px-3 font-mono text-white font-semibold">${formatCurrency(r.act)}</td>
          <td class="py-2.5 px-3 font-mono text-slate-400">${formatCurrency(r.bgt)}</td>
          <td class="py-2.5 px-3 font-mono ${diffClass}">${formatCurrency(diff)}</td>
          <td class="py-2.5 px-3 font-mono ${diffClass}">${formatPercent(diffPct)}</td>
        </tr>
      `;
    });
    tableBody.innerHTML = html;
  }
}

// --- Report 6: Interactive Data Explorer ---
function renderDataExplorer() {
  const data = window.FINANCIAL_DATA;
  if (!data) return;

  const selector = document.getElementById('explorer-table-select');
  const tableName = selector ? selector.value : state.explorerTable;
  state.explorerTable = tableName;

  let records = [];
  let columns = [];

  if (tableName === 'Fact_Financials') {
    columns = ['fKey', 'dKey', 'year', 'quarter', 'monthYear', 'act', 'bgt'];
    records = data.financials;
  } else if (tableName === 'Fact_CashFlow') {
    columns = ['key', 'year', 'monthYear', 'category', 'subCategory', 'inflow', 'outflow', 'net'];
    records = data.cashflow;
  } else if (tableName === 'Dim_Account') {
    columns = ['key', 'code', 'name', 'class', 'category', 'hierarchy'];
    records = data.accounts;
  } else if (tableName === 'Dim_Department') {
    columns = ['key', 'code', 'name', 'head', 'costCenter'];
    records = data.departments;
  } else if (tableName === 'Dim_Region') {
    columns = ['key', 'code', 'name', 'tier', 'country'];
    records = data.regions;
  }

  // Filter by search query
  if (state.explorerSearch.trim()) {
    const q = state.explorerSearch.toLowerCase();
    records = records.filter(r => {
      return Object.values(r).some(val => String(val).toLowerCase().includes(q));
    });
  }

  // Pagination
  const total = records.length;
  const start = (state.explorerPage - 1) * state.explorerPageSize;
  const pageRecords = records.slice(start, start + state.explorerPageSize);
  const totalPages = Math.ceil(total / state.explorerPageSize) || 1;

  document.getElementById('explorer-count-info').textContent = 
    `Showing ${total > 0 ? start + 1 : 0} to ${Math.min(start + state.explorerPageSize, total)} of ${formatNumber(total)} records`;
  document.getElementById('explorer-page-info').textContent = `Page ${state.explorerPage} of ${totalPages}`;

  // Render headers
  const headEl = document.getElementById('explorer-table-head');
  if (headEl) {
    headEl.innerHTML = `<tr>${columns.map(c => `<th class="py-2 px-3 text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-slate-700">${c}</th>`).join('')}</tr>`;
  }

  // Render rows
  const bodyEl = document.getElementById('explorer-table-body');
  if (bodyEl) {
    let html = '';
    pageRecords.forEach(r => {
      html += `<tr class="hover:bg-slate-800/40 border-b border-slate-800 text-[11px] font-mono text-slate-300">`;
      columns.forEach(c => {
        let v = r[c];
        if (typeof v === 'number' && (c === 'act' || c === 'bgt' || c === 'inflow' || c === 'outflow' || c === 'net')) {
          v = formatCurrency(v);
        }
        html += `<td class="py-2 px-3">${v}</td>`;
      });
      html += `</tr>`;
    });
    bodyEl.innerHTML = html;
  }
}

// -----------------------------------------------------------------------------
// 6. EVENT HANDLERS & NAVIGATION
// -----------------------------------------------------------------------------
function refreshAllViews() {
  const { facts, cashflow } = getFilteredData();
  const metrics = computeMetrics(facts);

  updateTopBar(metrics);

  // Render all active views
  renderExecutiveSummary(facts);
  renderRevenueMargins(facts);
  renderOpexManagement(facts);
  renderCashFlow(cashflow);
  renderVarianceWaterfall(facts);
  renderDataExplorer();
}

function switchTab(tabId) {
  state.activeTab = tabId;

  // Toggle tab contents
  document.querySelectorAll('.tab-view').forEach(view => {
    view.classList.add('hidden');
  });
  const activeView = document.getElementById(tabId);
  if (activeView) activeView.classList.remove('hidden');

  // Update nav buttons
  document.querySelectorAll('.nav-tab-btn').forEach(btn => {
    if (btn.getAttribute('data-target') === tabId) {
      btn.className = 'nav-tab-btn flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white shadow-sm transition';
    } else {
      btn.className = 'nav-tab-btn flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition';
    }
  });

  // Re-trigger chart resize for active tab
  setTimeout(() => {
    Object.values(charts).forEach(c => c && c.resize && c.resize());
  }, 50);
}

function setupEventListeners() {
  // Filters
  document.getElementById('filter-year')?.addEventListener('change', (e) => {
    state.year = e.target.value;
    refreshAllViews();
  });

  document.getElementById('filter-quarter')?.addEventListener('change', (e) => {
    state.quarter = e.target.value;
    refreshAllViews();
  });

  document.getElementById('filter-region')?.addEventListener('change', (e) => {
    state.region = e.target.value;
    refreshAllViews();
  });

  document.getElementById('filter-department')?.addEventListener('change', (e) => {
    state.department = e.target.value;
    refreshAllViews();
  });

  document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
    state.year = 'all';
    state.quarter = 'all';
    state.region = 'all';
    state.department = 'all';

    const y = document.getElementById('filter-year'); if (y) y.value = 'all';
    const q = document.getElementById('filter-quarter'); if (q) q.value = 'all';
    const r = document.getElementById('filter-region'); if (r) r.value = 'all';
    const d = document.getElementById('filter-department'); if (d) d.value = 'all';

    refreshAllViews();
  });

  // Tab navigation
  document.querySelectorAll('.nav-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      if (target) switchTab(target);
    });
  });

  // Data Explorer controls
  document.getElementById('explorer-table-select')?.addEventListener('change', (e) => {
    state.explorerTable = e.target.value;
    state.explorerPage = 1;
    renderDataExplorer();
  });

  document.getElementById('explorer-search')?.addEventListener('input', (e) => {
    state.explorerSearch = e.target.value;
    state.explorerPage = 1;
    renderDataExplorer();
  });

  document.getElementById('explorer-prev')?.addEventListener('click', () => {
    if (state.explorerPage > 1) {
      state.explorerPage--;
      renderDataExplorer();
    }
  });

  document.getElementById('explorer-next')?.addEventListener('click', () => {
    state.explorerPage++;
    renderDataExplorer();
  });

  // CSV Export
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    exportCurrentDataToCsv();
  });

  // Theme Toggle
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    document.documentElement.classList.toggle('light', state.theme === 'light');
    refreshAllViews();
  });
}

function exportCurrentDataToCsv() {
  const { facts } = getFilteredData();
  const data = window.FINANCIAL_DATA;

  let csv = 'FactKey,DateKey,Year,Quarter,MonthYear,AccountCode,AccountName,AccountClass,DepartmentName,RegionName,ActualAmount,BudgetAmount,VarianceAmount\n';
  facts.forEach(f => {
    const acc = data.accounts.find(a => a.key === f.aKey) || {};
    const dept = data.departments.find(d => d.key === f.deptKey) || {};
    const reg = data.regions.find(r => r.key === f.rKey) || {};
    const diff = f.act - f.bgt;
    csv += `${f.fKey},${f.dKey},${f.year},${f.quarter},"${f.monthYear}","${acc.code || ''}","${acc.name || ''}","${acc.class || ''}","${dept.name || ''}","${reg.name || ''}",${f.act},${f.bgt},${diff.toFixed(2)}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `financial_export_${state.year}_${state.region}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  refreshAllViews();
});
