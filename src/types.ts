export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // ISO format YYYY-MM-DD
}

export interface BudgetLimit {
  category: string;
  limit: number;
}

export interface FinancialData {
  transactions: Transaction[];
  budgets: BudgetLimit[];
}