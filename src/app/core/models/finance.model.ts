export type Category = 'NEEDS' | 'WANTS' | 'INVESTMENTS' | 'EMERGENCY';

/** Month index type (0-11 for JAN-DEC) */
export type MonthIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** 
 * Monthly amounts as a 12-element tuple (JAN-DEC).
 * Each element represents the amount for that month.
 */
export type MonthlyAmounts = [number, number, number, number, number, number, 
                              number, number, number, number, number, number];

/**
 * A planned transaction with per-month amounts.
 * Used by all category pages as the source of truth for PLANNING.
 */
export interface CategoryTransaction {
  id: string;
  name: string;
  amounts: MonthlyAmounts;
}

/**
 * An actual transaction entry.
 * Can be linked to a goal (if Investment/Savings).
 */
export interface ActualTransaction {
  id: string;
  parentId: string; // ID of the planned transaction this corresponds to (optional link)
  category: Category;
  monthIndex: MonthIndex;
  date: string; // ISO date string
  amount: number;
  linkedGoalId?: string; // Optional link to a financial goal
}

/**
 * A financial goal.
 */
export interface Goal {
  id: string; // Generated or mapped from Name
  name: string;
  linkedFunds: string[]; // List of Fund/Transaction Names that contribute to this goal
  monthlySIP: number;
  targetAmount: number;
  currentValue: number;
  liquid: boolean;
  targetDate?: string; // Optional (not in JSON but useful)
  startDate?: string;
}

/**
 * Liability Data Models
 */
export interface LiabilityItem {
  name: string;
  monthly: Record<string, number>; // e.g. "JUL": 1000
}

export interface Liability {
  id: string;
  type: 'CREDIT_CARD' | 'HOME_LOAN' | 'PERSONAL_LOAN' | 'FRIEND_OR_FAMILY_LOAN';
  name: string;
  linkedCategory: Category;
  countInBudget: boolean;
  items: LiabilityItem[];
  isCollapsed?: boolean; // UI state
}

/** Alias for backward compatibility */
export type NeedsTransaction = CategoryTransaction;

/**
 * Default transactions for each category.
 * Seeded from Excel screenshot data.
 */
export const DEFAULT_TRANSACTIONS: Record<Category, Omit<CategoryTransaction, 'id'>[]> = {
  NEEDS: [
    { name: 'Phone', amounts: [825, 825, 825, 825, 825, 825, 825, 825, 825, 825, 825, 825] },
    { name: 'Travelling', amounts: [7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500] },
    { name: 'Food', amounts: [7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500, 7500] },
    { name: 'Utilities', amounts: [1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500] },
    { name: 'Max Life Term Insurance', amounts: [1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57, 1768.57] },
    { name: 'LIC', Amounts: [4200, 0, 0, 4200, 0, 0, 4200, 0, 0, 4200, 0, 0] } as any, // Fixing typo below
    { name: 'Rent', amounts: [12000, 12000, 12000, 12000, 12000, 12000, 12000, 12000, 12000, 12000, 12000, 12000] },
    { name: 'Axis credit', amounts: [5464.30, 5464.30, 4887.09, 4887.09, 4887.09, 4887.09, 0, 0, 0, 0, 0, 0] },
    { name: 'Home loan', amounts: [20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000] },
    { name: 'Axis personal Loan', amounts: [23769, 23769, 23769, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: 'HDFC credit', amounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: 'Owe', amounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
  ],
  WANTS: [
    { name: 'Shopping', amounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: 'Online Shopping', amounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
  ],
  INVESTMENTS: [
    { name: 'Mutual Funds', amounts: [20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000] },
    { name: 'Stocks', amounts: [16250, 16250, 16250, 16250, 16250, 16250, 16250, 16250, 16250, 16250, 16250, 16250] }
  ],
  EMERGENCY: [
    { name: 'Liquid Mutual Funds', amounts: [10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000] },
    { name: 'Savings AC', amounts: [4500, 4500, 4500, 4500, 4500, 4500, 4500, 4500, 4500, 4500, 4500, 4500] }
  ]
};

// Fix typo in LIC immediately above
DEFAULT_TRANSACTIONS.NEEDS[5].amounts = [4200, 0, 0, 4200, 0, 0, 4200, 0, 0, 4200, 0, 0];
(DEFAULT_TRANSACTIONS.NEEDS[5] as any).Amounts = undefined;

/**
 * Legacy planned payment structure.
 * Deprecated - use CategoryTransaction instead.
 */
export interface PlannedPayment {
  name: string;
  category: Category;
  amount: number;
  startMonth: number;
  endMonth: number;
}

/**
 * Actual spending data structure.
 * Maps Category -> Month -> Amount spent
 */
export type ActualSpending = Record<Category, Record<MonthIndex, number>>;

export interface FinanceYear {
  year: number;
  monthlyIncome: number;
  allocationPolicy: Record<Category, number>;
  payments: PlannedPayment[];
  /** Optional actual spending data; defaults to 0 if not provided */
  actualSpending?: ActualSpending;
}

