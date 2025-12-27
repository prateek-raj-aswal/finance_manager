import { FinanceYear } from '../core/models/finance.model';

export const FINANCE_2026: FinanceYear = {
  year: 2026,
  monthlyIncome: 145000,
  allocationPolicy: {
    NEEDS: 50,
    WANTS: 15,
    INVESTMENTS: 25,
    EMERGENCY: 10
  },
  payments: [
    { name: 'Rent', category: 'NEEDS', amount: 12000, startMonth: 0, endMonth: 11 },
    { name: 'Food', category: 'NEEDS', amount: 7500, startMonth: 0, endMonth: 11 },
    { name: 'Phone', category: 'NEEDS', amount: 825, startMonth: 0, endMonth: 11 },
    { name: 'Home Loan', category: 'NEEDS', amount: 20000, startMonth: 6, endMonth: 11 },

    { name: 'Equity MF', category: 'INVESTMENTS', amount: 20000, startMonth: 0, endMonth: 11 },
    { name: 'Stocks', category: 'INVESTMENTS', amount: 16250, startMonth: 0, endMonth: 11 },

    { name: 'Liquid MF', category: 'EMERGENCY', amount: 10000, startMonth: 0, endMonth: 11 },
    { name: 'Savings A/C', category: 'EMERGENCY', amount: 4500, startMonth: 0, endMonth: 11 }
  ]
};
