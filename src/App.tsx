import React, { useState, useEffect, useMemo } from 'react';
import './App.css';
import { 
  PlusCircle, Wallet, TrendingDown, TrendingUp, Trash2, 
  PieChart as PieChartIcon, LayoutDashboard, Settings, Save, Moon, Sun 
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend 
} from 'recharts';
import { Transaction, TransactionType, BudgetLimit, FinancialData } from './types';
import { currencyOptions, CurrencyCode, getDefaultCurrencyCode } from './currency';
import { decryptPayload, encryptPayload } from './security';

// --- Constants ---
const COLORS = ['#6366f1', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
const STORAGE_KEY = 'finplan_vault';
const todayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(new Date());

const generateTransactionId = (): string => {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const formatDateForInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (value: string): string => {
  const [year, month, day] = value.split('-').map(Number);
  const parsedDate = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsedDate);
};

const App: React.FC = () => {
  type ThemeMode = 'system' | 'light' | 'dark';
  type AppSettings = { currency: CurrencyCode; theme: ThemeMode; onboardingComplete: boolean; authEnabled: boolean };

  const readSettings = (): AppSettings => {
    if (typeof window === 'undefined') {
      return { currency: 'USD', theme: 'system', onboardingComplete: false, authEnabled: true };
    }

    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      const locale = window.navigator.language || 'en-US';
      return { currency: getDefaultCurrencyCode(locale), theme: 'system', onboardingComplete: false, authEnabled: true };
    }

    return { currency: 'USD', theme: 'system', onboardingComplete: false, authEnabled: true };
  };

  const [data, setData] = useState<FinancialData>({ transactions: [], budgets: [] });
  const [settings, setSettings] = useState<AppSettings>(readSettings);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'plan'>('dashboard');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');
  const [showOnboarding, setShowOnboarding] = useState(!settings.onboardingComplete);
  const [lockPassword, setLockPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authError, setAuthError] = useState('');
  const [hasStoredVault, setHasStoredVault] = useState(false);
  const [locale] = useState<string>(() => (typeof navigator !== 'undefined' ? navigator.language : 'en-US'));

  // Form States
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(formatDateForInput(new Date()));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedVault = window.localStorage.getItem(STORAGE_KEY);
    setHasStoredVault(Boolean(savedVault));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !isUnlocked) return;

    const persist = async () => {
      const payload = { data, settings };
      const encrypted = await encryptPayload(payload, lockPassword);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
    };

    persist();
  }, [data, settings, isUnlocked, lockPassword]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setResolvedTheme('light');
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const updateTheme = () => {
      const nextTheme = mediaQuery.matches ? 'dark' : 'light';
      setResolvedTheme(nextTheme);
    };

    updateTheme();
    mediaQuery.addEventListener('change', updateTheme);
    return () => mediaQuery.removeEventListener('change', updateTheme);
  }, []);

  useEffect(() => {
    const theme = settings.theme === 'system' ? resolvedTheme : settings.theme;
    document.documentElement.style.colorScheme = theme;
    document.body.style.background = theme === 'dark' ? '#020617' : '#f5f7ff';
    document.body.style.color = theme === 'dark' ? '#f8fafc' : '#111827';
  }, [resolvedTheme, settings.theme]);

  const theme = settings.theme === 'system' ? resolvedTheme : settings.theme;

  const updateSettings = (changes: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...changes }));
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockPassword) {
      setAuthError('Enter a password to unlock your local vault.');
      return;
    }

    try {
      const encrypted = window.localStorage.getItem(STORAGE_KEY);
      if (!encrypted) {
        setHasStoredVault(false);
        setShowOnboarding(true);
        return;
      }

      const parsed = JSON.parse(encrypted);
      const decrypted = await decryptPayload<{ data: FinancialData; settings: AppSettings }>(parsed, lockPassword);
      setData(decrypted.data);
      setSettings(decrypted.settings);
      setIsUnlocked(true);
      setAuthError('');
      setHasStoredVault(true);
    } catch {
      setAuthError('Incorrect password. Please try again.');
    }
  };

  const handleCreateLock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockPassword || lockPassword !== confirmPassword) {
      setAuthError('Please choose matching passwords.');
      return;
    }

    const payload = { data, settings: { ...settings, authEnabled: true, onboardingComplete: true } };
    const encrypted = await encryptPayload(payload, lockPassword);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
    setSettings(prev => ({ ...prev, authEnabled: true, onboardingComplete: true }));
    setIsUnlocked(true);
    setHasStoredVault(true);
    setShowOnboarding(false);
    setAuthError('');
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: settings.currency,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockPassword || lockPassword !== confirmPassword) {
      setAuthError('Please choose matching passwords.');
      return;
    }

    const payload = { data, settings: { ...settings, authEnabled: true, onboardingComplete: true } };
    const encrypted = await encryptPayload(payload, lockPassword);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
    setSettings(prev => ({ ...prev, authEnabled: true, onboardingComplete: true }));
    setIsUnlocked(true);
    setHasStoredVault(true);
    setShowOnboarding(false);
    setAuthError('');
  };

  const cycleTheme = () => {
    const nextTheme: ThemeMode = settings.theme === 'system' ? 'light' : settings.theme === 'light' ? 'dark' : 'system';
    updateSettings({ theme: nextTheme });
  };

  // --- Calculated Values (Memoized for Performance) ---
  const stats = useMemo(() => {
    const income = data.transactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);

    const expenses = data.transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);

    return { income, expenses, balance: income - expenses };
  }, [data.transactions]);

  const categorySpending = useMemo(() => {
    const spendingMap: Record<string, number> = {};
    data.transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        spendingMap[t.category] = (spendingMap[t.category] || 0) + t.amount;
      });

    return Object.entries(spendingMap).map(([name, value]) => ({ name, value }));
  }, [data.transactions]);

  // --- Actions ---
  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc || !amount || !category) return alert("Please fill all fields");

    const newTx: Transaction = {
      id: generateTransactionId(),
      description: desc,
      amount: parseFloat(amount),
      type,
      category,
      date,
    };

    setData(prev => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
    setDesc(''); setAmount('');
  };

  const deleteTransaction = (id: string) => {
    setData(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) }));
  };

  const updateBudgetLimit = (cat: string, limit: number) => {
    setData(prev => {
      const otherBudgets = prev.budgets.filter(b => b.category !== cat);
      return { ...prev, budgets: [...otherBudgets, { category: cat, limit }] };
    });
  };

  if (showOnboarding) {
    return (
      <div className="app-shell" data-theme={theme}>
        <div className="onboarding-overlay">
          <div className="onboarding-card">
            <div className="onboarding-icon">🔐</div>
            <h3>{hasStoredVault ? 'Unlock your local vault' : 'Secure your local vault'}</h3>
            <p>{hasStoredVault ? 'Enter your password to access your saved finance data.' : 'Choose a password and your preferred settings to protect your local finance data.'}</p>
            <form onSubmit={hasStoredVault ? handleUnlock : handleCompleteOnboarding} className="app-form">
              <label className="onboarding-label">Currency</label>
              <select
                className="app-input"
                value={settings.currency}
                onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
                aria-label="Currency"
              >
                {currencyOptions.map(option => (
                  <option key={option.code} value={option.code}>{option.label}</option>
                ))}
              </select>
              <label className="onboarding-label">Appearance</label>
              <select
                className="app-input"
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}
                aria-label="Appearance"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
              <input
                type="password"
                placeholder="Choose a password"
                value={lockPassword}
                onChange={(e) => setLockPassword(e.target.value)}
                className="app-input"
              />
              {!hasStoredVault && (
                <input
                  type="password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="app-input"
                />
              )}
              {authError && <p className="app-subtitle" style={{ color: '#ef4444' }}>{authError}</p>}
              <button className="app-button onboarding-button" type="submit">{hasStoredVault ? 'Unlock vault' : 'Create vault lock'}</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <nav className="app-sidebar">
        <div className="app-sidebar-brand">
          <Wallet className="app-sidebar-icon" />
          <div>
            <div className="app-sidebar-title">FinPlan</div>
            <span className="app-sidebar-badge">Local</span>
          </div>
        </div>

        <div className="app-nav-list">
          <NavItem active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<LayoutDashboard size={20}/>} label="Dashboard" />
          <NavItem active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')} icon={<Save size={20}/>} label="Transactions" />
          <NavItem active={activeTab === 'plan'} onClick={() => setActiveTab('plan')} icon={<Settings size={20}/>} label="Budget Planning" />
        </div>

        <div className="app-sidebar-footer">
          Data stays on this device. Your spending plan stays private and secure.
        </div>
      </nav>

      <main className="app-main">
        <div className="app-surface">
          <div className="app-toolbar">
            <div>
              <p className="app-eyebrow">Personal finance</p>
              <h2 className="app-heading">{activeTab === 'dashboard' ? 'Financial Overview' : activeTab === 'transactions' ? 'Transactions' : 'Budget Planning'}</h2>
              <p className="app-subtitle">{todayLabel}</p>
            </div>
            <div className="app-toolbar-actions">
              <label className="app-currency-control" htmlFor="currency-select">
                <span>Currency</span>
                <select
                  id="currency-select"
                  value={settings.currency}
                  onChange={(e) => updateSettings({ currency: e.target.value as CurrencyCode })}
                  aria-label="Currency"
                >
                  {currencyOptions.map(option => (
                    <option key={option.code} value={option.code}>{option.code}</option>
                  ))}
                </select>
              </label>
              <button
                className="app-theme-toggle"
                onClick={cycleTheme}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <div className="app-pill">{settings.theme === 'system' ? `System • ${theme}` : settings.theme}</div>
            </div>
          </div>

          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="app-hero-card">
                <div>
                  <p className="app-eyebrow">Your balance</p>
                  <h3 className="app-hero-title">{formatCurrency(stats.balance)}</h3>
                  <p className="app-hero-copy">A calm view of your income, expenses, and spending trends.</p>
                </div>
                <div className="app-hero-badge">On track</div>
              </div>

              <div className="app-grid-3">
                <StatCard title="Current Balance" amount={stats.balance} color="text-indigo-600" accent="accent-indigo" formatCurrency={formatCurrency} />
                <StatCard title="Total Income" amount={stats.income} color="text-green-600" icon={<TrendingUp size={20}/>} accent="accent-green" formatCurrency={formatCurrency} />
                <StatCard title="Total Expenses" amount={stats.expenses} color="text-red-600" icon={<TrendingDown size={20}/>} accent="accent-red" formatCurrency={formatCurrency} />
              </div>

              <div className="app-grid-2">
                <div className="app-card app-chart-card">
                  <h3 className="app-card-title"><PieChartIcon size={18}/> Spending by Category</h3>
                  <ResponsiveContainer width="100%" height="90%">
                    <PieChart>
                      <Pie data={categorySpending} innerRadius={58} outerRadius={82} paddingAngle={5} dataKey="value">
                        {categorySpending.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="app-card app-chart-card">
                  <h3 className="app-card-title">Budget vs Actual</h3>
                  <ResponsiveContainer width="100%" height="90%">
                    <BarChart data={data.budgets.map(b => ({ 
                      name: b.category, 
                      Limit: b.limit, 
                      Actual: categorySpending.find(cs => cs.name === b.category)?.value || 0 
                    }))}>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Limit" fill="#dbeafe" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Actual" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="app-grid-3">
              <div className="app-stack">
                <section className="app-card app-form-card">
                  <h3 className="app-card-title"><PlusCircle size={20}/> Add Entry</h3>
                  <form onSubmit={handleAddTransaction} className="app-form">
                    <input type="text" placeholder="Description" value={desc} onChange={e => setDesc(e.target.value)} className="app-input" />
                    <input type="number" placeholder="Amount" value={amount} onChange={e => setAmount(e.target.value)} className="app-input" />
                    <div className="app-form-row">
                      <select value={type} onChange={e => setType(e.target.value as TransactionType)} className="app-input app-select">
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                      </select>
                      <input type="text" placeholder="Category (e.g. Food)" value={category} onChange={e => setCategory(e.target.value)} className="app-input" />
                    </div>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className="app-input" />
                    <button className="app-button">Save Transaction</button>
                  </form>
                </section>
              </div>

              <div className="app-table-card">
                <section className="app-card app-table-shell">
                  <table className="app-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th className="text-right">Amount</th>
                        <th className="text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.transactions.map(t => (
                        <tr key={t.id}>
                          <td>{formatDisplayDate(t.date)}</td>
                          <td>{t.description}</td>
                          <td><span className="app-chip">{t.category}</span></td>
                          <td className={`text-right ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                            {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                          </td>
                          <td className="text-center">
                            <button onClick={() => deleteTransaction(t.id)} className="app-icon-button"><Trash2 size={18}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'plan' && (
            <div className="app-plan-layout">
              <p className="app-subtitle">Set monthly spending limits to stay on top of your goals.</p>

              <div className="app-card app-plan-card">
                {data.budgets.map(b => (
                  <BudgetRow 
                    key={b.category} 
                    budget={b} 
                    actual={categorySpending.find(cs => cs.name === b.category)?.value || 0} 
                    onLimitChange={(val) => updateBudgetLimit(b.category, val)}
                    formatCurrency={formatCurrency}
                  />
                ))}
                <div className="app-plan-footer">
                  <input id="newCat" type="text" placeholder="Category Name" className="app-input" />
                  <input id="newLim" type="number" placeholder={`Limit ${settings.currency}`} className="app-input app-input-short" />
                  <button 
                    onClick={() => {
                      const cat = (document.getElementById('newCat') as HTMLInputElement).value;
                      const lim = parseFloat((document.getElementById('newLim') as HTMLInputElement).value);
                      if(cat && lim) updateBudgetLimit(cat, lim);
                    }}
                    className="app-button"
                  >
                    Add Category
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

// --- Sub-Components for Cleanliness ---

const NavItem = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
  <button 
    onClick={onClick}
    className={`app-nav-item ${active ? 'active' : ''}`}
  >
    {icon} {label}
  </button>
);

const StatCard = ({ title, amount, color, icon, accent, formatCurrency }: { title: string, amount: number, color: string, icon?: React.ReactNode, accent?: string, formatCurrency: (value: number) => string }) => (
  <div className={`app-card stat-card ${accent || ''}`}>
    <div className="stat-card-header">
      {title} {icon}
    </div>
    <div className={`stat-card-value ${color}`}>{formatCurrency(amount)}</div>
  </div>
);

const BudgetRow = ({ budget, actual, onLimitChange, formatCurrency }: { budget: BudgetLimit, actual: number, onLimitChange: (v: number) => void, formatCurrency: (value: number) => string }) => {
  const percent = Math.min((actual / budget.limit) * 100, 100);
  return (
    <div className="budget-row">
      <div className="budget-row-top">
        <span className="budget-row-title">{budget.category}</span>
        <div className="budget-row-input-wrap">
          <span className="budget-row-label">Limit: $</span>
          <input 
            type="number" 
            value={budget.limit} 
            onChange={(e) => onLimitChange(parseFloat(e.target.value))}
            className="budget-input"
          />
        </div>
      </div>
      <div className="budget-row-meta">
        <span className={actual > budget.limit ? 'budget-row-warning' : 'budget-row-neutral'}>
          {actual > budget.limit ? 'Over Budget!' : 'Under Limit'}
        </span>
        <span>{formatCurrency(actual)} / {formatCurrency(budget.limit)}</span>
      </div>
      <div className="budget-bar">
        <div 
          className={`budget-bar-fill ${percent > 90 ? 'over' : percent > 70 ? 'warn' : 'ok'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};

export default App;