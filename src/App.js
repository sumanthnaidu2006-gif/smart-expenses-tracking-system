import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const categories = [
  'Food',
  'Transport',
  'Shopping',
  'Rent',
  'Health',
  'Entertainment',
  'Utilities',
  'Other',
];

const overviewOptions = ['7 Days', '30 Days', '90 Days', 'Custom'];
const analyticsRanges = ['Last 30 Days', 'Last 90 Days', 'Last Year'];
const currencyOptions = [
  { code: 'USD', label: 'United States Dollar ($)' },
  { code: 'INR', label: 'Indian Rupee (₹)' },
];
const themeOptions = ['Light', 'Dark', 'Auto'];

const today = new Date();
const todayIso = today.toISOString().slice(0, 10);

function formatCurrency(value, currency = 'USD') {
  const localeMap = {
    USD: 'en-US',
    INR: 'en-IN',
  };
  const locale = localeMap[currency] || 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(value);
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [activeTheme, setActiveTheme] = useState('light');
  const [budget, setBudget] = useState('');
  const [savedBudget, setSavedBudget] = useState(0);
  const [overviewRange, setOverviewRange] = useState('30 Days');
  const [analyticsRange, setAnalyticsRange] = useState('Last 30 Days');
  const [analyticsFrom, setAnalyticsFrom] = useState(() => {
    const start = new Date();
    start.setDate(start.getDate() - 30);
    return start.toISOString().slice(0, 10);
  });
  const [analyticsTo, setAnalyticsTo] = useState(todayIso);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: '',
    vendor: '',
    date: todayIso,
    notes: '',
    recurring: false,
  });
  const [expenses, setExpenses] = useState([]);
  const [currency, setCurrency] = useState('USD');
  const [themeMode, setThemeMode] = useState('Light');
  const [textSize, setTextSize] = useState(100);
  const [showHelp, setShowHelp] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      const storedExpenses = localStorage.getItem('expenseTrackerExpenses');
      const storedBudget = localStorage.getItem('expenseTrackerBudget');
      const storedCurrency = localStorage.getItem('expenseTrackerCurrency');
      const storedThemeMode = localStorage.getItem('expenseTrackerThemeMode');
      const storedTextSize = localStorage.getItem('expenseTrackerTextSize');

      if (storedExpenses) {
        setExpenses(JSON.parse(storedExpenses));
      }
      if (storedBudget) {
        setSavedBudget(Number(storedBudget));
      }
      if (storedCurrency) {
        setCurrency(storedCurrency);
      }
      if (storedThemeMode) {
        setThemeMode(storedThemeMode);
      }
      if (storedTextSize) {
        setTextSize(Number(storedTextSize));
      }
    } catch (error) {
      console.error('Failed to load saved settings:', error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('expenseTrackerExpenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('expenseTrackerBudget', String(savedBudget));
  }, [savedBudget]);

  useEffect(() => {
    localStorage.setItem('expenseTrackerCurrency', currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('expenseTrackerThemeMode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem('expenseTrackerTextSize', String(textSize));
  }, [textSize]);

  useEffect(() => {
    if (themeMode === 'Auto') {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      setActiveTheme(prefersDark ? 'dark' : 'light');
    } else {
      setActiveTheme(themeMode.toLowerCase());
    }
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${textSize}%`;
  }, [textSize]);

  const handleNav = (page) => setActivePage(page);

  const formatMoney = (value) => formatCurrency(value, currency);

  const getDateRange = (from, to) => {
    const fromDate = new Date(from);
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);
    return { fromDate, toDate };
  };

  const filteredAnalyticsExpenses = useMemo(() => {
    const { fromDate, toDate } = getDateRange(analyticsFrom, analyticsTo);
    return expenses.filter((expense) => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= fromDate && expenseDate <= toDate;
    });
  }, [analyticsFrom, analyticsTo, expenses]);

  const analyticsTotalsByCategory = useMemo(() => {
    return filteredAnalyticsExpenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {});
  }, [filteredAnalyticsExpenses]);

  const analyticsSummary = useMemo(() => {
    const total = filteredAnalyticsExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const days = Math.max(1, Math.ceil((new Date(analyticsTo) - new Date(analyticsFrom)) / (1000 * 60 * 60 * 24)) + 1);
    const averageDaily = total / days;
    const highest = filteredAnalyticsExpenses.reduce((max, expense) => Math.max(max, expense.amount), 0);
    const merchantCounts = filteredAnalyticsExpenses.reduce((acc, expense) => {
      if (expense.vendor) {
        acc[expense.vendor] = (acc[expense.vendor] || 0) + expense.amount;
      }
      return acc;
    }, {});
    const topMerchant = Object.entries(merchantCounts).sort((a, b) => b[1] - a[1])[0];
    return {
      total,
      averageDaily,
      highest,
      topMerchant: topMerchant ? `${topMerchant[0]} (${formatCurrency(topMerchant[1], currency)})` : '-',
      transactionCount: filteredAnalyticsExpenses.length,
    };
  }, [filteredAnalyticsExpenses, analyticsFrom, analyticsTo, currency]);

  const analyticsTrend = useMemo(() => {
    const timeline = filteredAnalyticsExpenses.reduce((acc, expense) => {
      const date = new Date(expense.date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc[key] = (acc[key] || 0) + expense.amount;
      return acc;
    }, {});
    return Object.entries(timeline)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, value]) => ({ month, value }));
  }, [filteredAnalyticsExpenses]);

  const handleAnalyticsRange = (range) => {
    setAnalyticsRange(range);
    const end = new Date();
    const down = range === 'Last Year' ? 365 : range === 'Last 90 Days' ? 90 : 30;
    const start = new Date();
    start.setDate(end.getDate() - down + 1);
    setAnalyticsFrom(start.toISOString().slice(0, 10));
    setAnalyticsTo(end.toISOString().slice(0, 10));
  };

  const handleThemeMode = (mode) => {
    setThemeMode(mode);
  };

  const exportObject = (object, fileName) => {
    const blob = new Blob([JSON.stringify(object, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleExportJSON = () => {
    exportObject({ expenses, budget: savedBudget, settings: { currency, themeMode, textSize } }, 'expense-tracker-data.json');
  };

  const handleExportCSV = () => {
    const rows = ['date,description,amount,category,vendor,recurring,notes'];
    expenses.forEach((expense) => {
      rows.push(
        `${expense.date},"${expense.description.replace(/"/g, '""')}",${expense.amount},${expense.category},"${expense.vendor.replace(/"/g, '""')}",${expense.recurring},"${expense.notes.replace(/"/g, '""')}"`
      );
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'expense-tracker-data.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleImportFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (imported.expenses) {
          setExpenses(imported.expenses);
        }
        if (imported.budget !== undefined) {
          setSavedBudget(Number(imported.budget));
        }
        if (imported.settings?.currency) {
          setCurrency(imported.settings.currency);
        }
        if (imported.settings?.themeMode) {
          setThemeMode(imported.settings.themeMode);
        }
        if (imported.settings?.textSize) {
          setTextSize(Number(imported.settings.textSize));
        }
      } catch (error) {
        console.error('Failed to import data:', error);
      }
    };
    reader.readAsText(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleBudgetSubmit = (event) => {
    event.preventDefault();
    const value = Number(budget);
    if (!isNaN(value) && value >= 0) {
      setSavedBudget(value);
      setBudget('');
    }
  };

  const handleFormChange = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleAddExpense = (event) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.description || !form.category || Number.isNaN(amount) || amount <= 0) {
      return;
    }
    const newExpense = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      description: form.description,
      amount,
      category: form.category,
      vendor: form.vendor,
      date: form.date,
      notes: form.notes,
      recurring: form.recurring,
    };
    setExpenses((current) => [newExpense, ...current]);
    setForm({
      description: '',
      amount: '',
      category: '',
      vendor: '',
      date: todayIso,
      notes: '',
      recurring: false,
    });
    setActivePage('Dashboard');
  };

  const spendingThisMonth = useMemo(() => {
    const month = today.getMonth();
    const year = today.getFullYear();
    return expenses.reduce((sum, expense) => {
      const expenseDate = new Date(expense.date);
      if (expenseDate.getMonth() === month && expenseDate.getFullYear() === year) {
        return sum + expense.amount;
      }
      return sum;
    }, 0);
  }, [expenses]);

  const recurringCount = useMemo(
    () => expenses.filter((expense) => expense.recurring).length,
    [expenses]
  );

  const topCategory = useMemo(() => {
    const totals = expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {});
    const winner = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    return winner ? `${winner[0]} (${formatCurrency(winner[1], currency)})` : '-';
  }, [expenses, currency]);

  const budgetStatus = savedBudget > 0 ? Math.min(100, (spendingThisMonth / savedBudget) * 100) : 0;

  const overviewTotal = useMemo(() => {
    const rangeDays = overviewRange === '7 Days' ? 7 : overviewRange === '90 Days' ? 90 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - rangeDays + 1);
    return expenses.reduce((sum, expense) => {
      const expenseDate = new Date(expense.date);
      if (expenseDate >= cutoff) {
        return sum + expense.amount;
      }
      return sum;
    }, 0);
  }, [expenses, overviewRange]);

  const overviewChartData = useMemo(() => {
    const rangeDays = overviewRange === '7 Days' ? 7 : overviewRange === '90 Days' ? 90 : 30;
    const chartDays = Array.from({ length: rangeDays }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (rangeDays - 1 - index));
      return date.toISOString().slice(0, 10);
    });

    const dailyTotals = chartDays.reduce((acc, date) => {
      acc[date] = 0;
      return acc;
    }, {});

    expenses.forEach((expense) => {
      if (dailyTotals[expense.date] !== undefined) {
        dailyTotals[expense.date] += expense.amount;
      }
    });

    return chartDays.map((date) => ({
      date,
      amount: dailyTotals[date] || 0,
    }));
  }, [expenses, overviewRange]);

  const overviewMaxAmount = useMemo(() => {
    return Math.max(10, ...overviewChartData.map((entry) => entry.amount));
  }, [overviewChartData]);

  const monthlyTotals = useMemo(() => {
    return expenses.reduce((acc, expense) => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      acc[monthKey] = (acc[monthKey] || 0) + expense.amount;
      return acc;
    }, {});
  }, [expenses]);

  const sortedMonthKeys = useMemo(() => Object.keys(monthlyTotals).sort(), [monthlyTotals]);

  const forecastAmount = useMemo(() => {
    if (!sortedMonthKeys.length) {
      return 0;
    }
    const keys = sortedMonthKeys.slice(-3);
    const historicalAverage = keys.reduce((sum, key) => sum + monthlyTotals[key], 0) / keys.length;
    const recurringTotal = expenses.reduce((sum, expense) => (expense.recurring ? sum + expense.amount : sum), 0);
    return Math.round((historicalAverage + recurringTotal * 0.1) * 100) / 100;
  }, [sortedMonthKeys, monthlyTotals, expenses]);

  const forecastExplanation = useMemo(() => {
    if (!sortedMonthKeys.length) {
      return 'Not enough history yet to create a forecast. Add more expenses to see predictions.';
    }
    const monthsUsed = Math.min(3, sortedMonthKeys.length);
    return `Forecast is based on the average of the last ${monthsUsed} month${monthsUsed === 1 ? '' : 's'} plus recurring amount influence.`;
  }, [sortedMonthKeys]);

  const forecastDrivers = useMemo(() => {
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 1);
    const recent = expenses.filter((expense) => new Date(expense.date) >= cutoff);
    const totals = recent.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
      return acc;
    }, {});
    return Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([category, amount]) => `${category}: ${formatCurrency(amount, currency)}`);
  }, [expenses, currency]);

  const pageHeader = activePage === 'Dashboard' ? 'Dashboard' : activePage === 'Add Expense' ? 'Add Expense' : activePage;

  return (
    <div className={`App ${activeTheme}`}>
      <aside className="sidebar">
        <div className="brand">
          <strong>Smart-Expense</strong>
          <span>Tracker</span>
        </div>
        <nav className="menu">
          {['Dashboard', 'Add Expense', 'Analytics', 'Settings'].map((item) => (
            <button
              key={item}
              className={`menu-item ${activePage === item ? 'active' : ''}`}
              onClick={() => handleNav(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <h1>{pageHeader}</h1>
          <div className="top-actions">
            <button className="secondary-button" onClick={() => setActiveTheme((current) => (current === 'light' ? 'dark' : 'light'))}>
              Theme
            </button>
            <button className="secondary-button" onClick={() => setShowHelp(true)}>
              Help
            </button>
          </div>
        </header>

        {activePage === 'Dashboard' && (
          <section className="dashboard">
            <div className="summary-grid">
              <article className="card highlight-card">
                <span className="card-label">This Month</span>
                <strong>{formatMoney(spendingThisMonth)}</strong>
              </article>
              <article className="card highlight-card">
                <span className="card-label">Budget Status</span>
                <strong>{Math.round(budgetStatus)}%</strong>
              </article>
              <article className="card highlight-card">
                <span className="card-label">Top Category</span>
                <strong>{topCategory}</strong>
              </article>
              <article className="card highlight-card">
                <span className="card-label">Recurring Items</span>
                <strong>{recurringCount}</strong>
              </article>
              <article className="card highlight-card">
                <span className="card-label">Forecast</span>
                <strong>{formatMoney(forecastAmount)}</strong>
                <div className="card-note">{forecastExplanation}</div>
              </article>
            </div>

            <section className="panel">
              <div className="panel-header">
                <h2>Monthly Budget</h2>
              </div>
              <form className="budget-form" onSubmit={handleBudgetSubmit}>
                <input
                  type="number"
                  placeholder="Set monthly budget"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  min="0"
                />
                <button type="submit" className="primary-button">
                  Set Budget
                </button>
              </form>
              <div className="budget-status">
                <div className="budget-bar">
                  <div className="budget-fill" style={{ width: `${budgetStatus}%` }} />
                </div>
                <div className="budget-summary">
                  <span>{formatMoney(spendingThisMonth)} of {formatMoney(savedBudget)}</span>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <h2>Spending Overview</h2>
              </div>
              <div className="overview-tabs">
                {overviewOptions.map((option) => (
                  <button
                    key={option}
                    className={`pill-button ${overviewRange === option ? 'active' : ''}`}
                    onClick={() => setOverviewRange(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <div className="overview-content">
                <div className="overview-summary">
                  <span className="small">Total spent</span>
                  <strong>{formatMoney(overviewTotal)}</strong>
                </div>
                <div className="overview-chart">
                  <div className="chart-grid">
                    {overviewChartData.map(({ date, amount }) => (
                      <div key={date} className="chart-bar-wrapper">
                        <div
                          className="chart-bar"
                          data-value={formatMoney(amount)}
                          style={{ height: `${Math.max(8, (amount / overviewMaxAmount) * 100)}%` }}
                        />
                        <span className="chart-bar-label">{date.slice(-2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-header">
                <h2>Forecast Explanation</h2>
              </div>
              <div className="forecast-explanation">
                <p>{forecastExplanation}</p>
                <strong>Top recent drivers</strong>
                {forecastDrivers.length > 0 ? (
                  <ul>
                    {forecastDrivers.map((driver) => (
                      <li key={driver}>{driver}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="small">No recent expenses yet to identify forecast drivers.</p>
                )}
              </div>
            </section>
          </section>
        )}

        {activePage === 'Add Expense' && (
          <section className="panel form-panel">
            <div className="panel-header">
              <h2>Add New Expense</h2>
            </div>
            <form className="expense-form" onSubmit={handleAddExpense}>
              <label>
                Description
                <input
                  type="text"
                  placeholder="What did you spend on?"
                  value={form.description}
                  onChange={(event) => handleFormChange('description', event.target.value)}
                />
              </label>
              <label>
                Amount
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(event) => handleFormChange('amount', event.target.value)}
                />
              </label>
              <label>
                Category
                <select
                  value={form.category}
                  onChange={(event) => handleFormChange('category', event.target.value)}
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Merchant/Vendor
                <input
                  type="text"
                  placeholder="e.g., Starbucks, Amazon"
                  value={form.vendor}
                  onChange={(event) => handleFormChange('vendor', event.target.value)}
                />
              </label>
              <label>
                Date
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => handleFormChange('date', event.target.value)}
                />
              </label>
              <label>
                Notes
                <textarea
                  placeholder="Add any additional notes..."
                  value={form.notes}
                  onChange={(event) => handleFormChange('notes', event.target.value)}
                />
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.recurring}
                  onChange={(event) => handleFormChange('recurring', event.target.checked)}
                />
                Mark as recurring (appears monthly)
              </label>
              <div className="form-actions">
                <button type="submit" className="primary-button">
                  Add Expense
                </button>
                <button type="button" className="secondary-button">
                  Voice Entry
                </button>
                <button type="button" className="secondary-button">
                  Receipt OCR
                </button>
              </div>
            </form>
          </section>
        )}

        {activePage === 'Analytics' && (
          <section className="panel analytics-panel">
            <div className="panel-header">
              <h2>Analytics</h2>
            </div>

            <div className="analytics-section">
              <div className="analytics-row">
                <div className="analytics-card card-block">
                  <h3>Analytics Period</h3>
                  <div className="date-input-row">
                    <label>
                      From
                      <input
                        type="date"
                        value={analyticsFrom}
                        onChange={(event) => setAnalyticsFrom(event.target.value)}
                      />
                    </label>
                    <label>
                      To
                      <input
                        type="date"
                        value={analyticsTo}
                        onChange={(event) => setAnalyticsTo(event.target.value)}
                      />
                    </label>
                  </div>
                  <div className="range-buttons">
                    {analyticsRanges.map((range) => (
                      <button
                        key={range}
                        className={`pill-button ${analyticsRange === range ? 'active' : ''}`}
                        onClick={() => handleAnalyticsRange(range)}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="analytics-row">
                <article className="analytics-card">
                  <span>Average Daily Spend</span>
                  <strong>{formatMoney(analyticsSummary.averageDaily)}</strong>
                </article>
                <article className="analytics-card">
                  <span>Highest Spend</span>
                  <strong>{formatMoney(analyticsSummary.highest)}</strong>
                </article>
                <article className="analytics-card">
                  <span>Top Merchant</span>
                  <strong>{analyticsSummary.topMerchant}</strong>
                </article>
                <article className="analytics-card">
                  <span>Transactions</span>
                  <strong>{analyticsSummary.transactionCount}</strong>
                </article>
              </div>

              <div className="analytics-row">
                <div className="analytics-card chart-card">
                  <h3>Spending by Category</h3>
                  {Object.entries(analyticsTotalsByCategory).length > 0 ? (
                    <ul className="category-list">
                      {Object.entries(analyticsTotalsByCategory)
                        .sort((a, b) => b[1] - a[1])
                        .map(([category, amount]) => (
                          <li key={category}>
                            <span>{category}</span>
                            <strong>{formatMoney(amount)}</strong>
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <div className="empty-state">Add expenses in the filtered period to see category spend.</div>
                  )}
                </div>

                <div className="analytics-card chart-card">
                  <h3>Trend Analysis</h3>
                  {analyticsTrend.length > 0 ? (
                    <ul className="trend-list">
                      {analyticsTrend.map(({ month, value }) => (
                        <li key={month}>
                          <span>{month}</span>
                          <strong>{formatMoney(value)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="empty-state">Add historical expenses to build a trend view.</div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}


        {activePage === 'Settings' && (
          <section className="panel settings-panel">
            <div className="panel-header">
              <h2>Settings</h2>
            </div>
            <div className="settings-grid">
              <div className="settings-card">
                <h3>Currency</h3>
                <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
                  {currencyOptions.map((option) => (
                    <option key={option.code} value={option.code}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="settings-card">
                <h3>Appearance</h3>
                <div className="theme-buttons">
                  {themeOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`pill-button ${themeMode === option ? 'active' : ''}`}
                      onClick={() => handleThemeMode(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <div className="slider-row">
                  <span>Text Size: {textSize}%</span>
                  <input
                    type="range"
                    min="80"
                    max="130"
                    value={textSize}
                    onChange={(event) => setTextSize(Number(event.target.value))}
                  />
                </div>
              </div>
              <div className="settings-card">
                <h3>Data Management</h3>
                <div className="settings-actions">
                  <button className="secondary-button" type="button" onClick={handleExportJSON}>Export as JSON</button>
                  <button className="secondary-button" type="button" onClick={handleExportCSV}>Export as CSV</button>
                  <button className="secondary-button" type="button" onClick={triggerFileInput}>Import Data</button>
                </div>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImportFile} />
          </section>
        )}

        {showHelp && (
          <div className="modal-backdrop" onClick={() => setShowHelp(false)}>
            <div className="modal" onClick={(event) => event.stopPropagation()}>
              <button className="modal-close" onClick={() => setShowHelp(false)} aria-label="Close help modal">×</button>
              <h2>Help & Tips</h2>
              <h3>Getting Started</h3>
              <ul>
                <li>Set your monthly budget in the Dashboard.</li>
                <li>Add expenses using the "Add Expense" section.</li>
                <li>View detailed analytics in the Analytics tab.</li>
                <li>Track your progress using the Analytics and Dashboard sections.</li>
              </ul>
              <h3>Features</h3>
              <ul>
                <li><strong>Voice Entry:</strong> Click the microphone icon to add expenses by voice.</li>
                <li><strong>Receipt OCR:</strong> Upload receipt photos to extract expense details.</li>
                <li><strong>Recurring Payments:</strong> Mark regular expenses to track them automatically.</li>
                <li><strong>Export Data:</strong> Export your data as JSON or CSV.</li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
