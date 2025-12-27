import { Injectable, inject } from '@angular/core';
import { BudgetConfigService } from './budget-config.service';
import { CategoryTransactionService } from './category-transaction.service';
import { LiabilityService } from './liability.service';
import { GoalService } from './goal.service';
import { Category, Liability } from '../models/finance.model';

export type HealthStatus = 'GREEN' | 'YELLOW' | 'RED';
export type HealthSection = 'CASHFLOW' | 'DEBT' | 'LIQUIDITY' | 'WEALTH' | 'BEHAVIOR' | 'ADVANCED';

export interface HealthMetric {
    id: string;
    section: HealthSection;
    name: string;
    value: string | number;
    formattedValue?: string;
    unit?: string;
    status: HealthStatus;
    tooltip: string;
    formula?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FinancialHealthService {
  private budgetService = inject(BudgetConfigService);
  private txnService = inject(CategoryTransactionService);
  private liabilityService = inject(LiabilityService);
  private goalService = inject(GoalService);

  private readonly CREDIT_LIMIT = 500000; // Assumed total credit limit

  getMetrics(): HealthMetric[] {
    const metrics: HealthMetric[] = [];
    const config = this.budgetService.load();
    const income = config.monthlyIncome;
    const currentMonth = new Date().getMonth();

    // Data Aggregation (Annualized)
    const annualIncome = income * 12;
    const totalNeeds = this.getCategoryAnnualTotal('NEEDS');
    const totalWants = this.getCategoryAnnualTotal('WANTS');
    const totalInv = this.getCategoryAnnualTotal('INVESTMENTS');
    const totalSavFlow = this.getCategoryAnnualTotal('EMERGENCY');
    const liquidGoalBase = this.goalService.getAll().filter(g => g.liquid).reduce((sum, g) => sum + g.currentValue, 0);
    const totalSav = totalSavFlow + liquidGoalBase;
    const totalLiability = this.liabilityService.getAll().reduce((sum, l) => sum + this.getLiabilityAnnualTotal(l), 0);
    
    // --- CASHFLOW ---
    // 1. Net Monthly Cashflow
    // Outflow should typically be just FLOW (current year expenses/investments)
    // totalSav here includes BASE which is wrong for Cashflow.
    // Revert totalSav to Flow for Cashflow calc.
    const totalOutflowAnnual = totalNeeds + totalWants + totalLiability + totalInv + totalSavFlow;
    const netCashflow = (annualIncome - totalOutflowAnnual) / 12;
    metrics.push(this.createMetric(
        'm_cashflow', 'CASHFLOW', 'Net Annual Cashflow', netCashflow, 'currency',
        netCashflow > 0 ? 'GREEN' : 'RED',
        'Remaining cash after all expenses, debt, and savings.',
        'Income - (Exp + Debt + Sav)'
    ));

    // 2. Savings Rate
    const savingsRate = annualIncome > 0 ? ((totalInv + totalSavFlow) / annualIncome) * 100 : 0;
    metrics.push(this.createMetric(
        'm_savings_rate', 'CASHFLOW', 'Savings Rate', savingsRate, 'percent',
        savingsRate >= 30 ? 'GREEN' : (savingsRate >= 20 ? 'YELLOW' : 'RED'),
        'Percentage of income saved/invested.',
        '(Sav + Inv) / Income'
    ));

    // 3. Fixed Obligation Ratio (Rent + Debt)
    // Find Rent
    const rentTxn = this.txnService.getAll('NEEDS').find(t => t.name.toLowerCase().includes('rent'));
    const annualRent = rentTxn ? rentTxn.amounts.reduce((a,b)=>a+b,0) : 0;
    const fixedObligation = annualIncome > 0 ? ((annualRent + totalLiability) / annualIncome) * 100 : 0;
    metrics.push(this.createMetric(
        'm_for', 'CASHFLOW', 'Fixed Obligation Ratio', fixedObligation, 'percent',
        fixedObligation <= 40 ? 'GREEN' : (fixedObligation <= 50 ? 'YELLOW' : 'RED'),
        'Percent of income locked in Rent & EMIs.',
        '(Rent + EMIs) / Income'
    ));

    // --- DEBT ---
    // 4. DTI
    const dti = annualIncome > 0 ? (totalLiability / annualIncome) * 100 : 0;
    metrics.push(this.createMetric(
        'm_dti', 'DEBT', 'Debt-to-Income', dti, 'percent',
        dti <= 30 ? 'GREEN' : (dti <= 40 ? 'YELLOW' : 'RED'),
        'Portion of income going to debt.',
        'Total EMIs / Income'
    ));

    // 5. Credit Utilization
    const liabilities = this.liabilityService.getAll();
    const ccLiabilities = liabilities.filter(l => l.type === 'CREDIT_CARD');
    const totalCC = ccLiabilities.reduce((sum, l) => sum + this.getLiabilityOutstanding(l), 0);
    const util = (totalCC / this.CREDIT_LIMIT) * 100;
    metrics.push(this.createMetric(
        'm_util', 'DEBT', 'Credit Utilization', util, 'percent',
        util <= 30 ? 'GREEN' : (util <= 50 ? 'YELLOW' : 'RED'),
        'Credit card usage vs limit.',
        'CC Outstanding / Limit'
    ));

    // 6. EMI Horizon (Max months)
    let maxMonths = 0;
    liabilities.forEach(l => {
        l.items.forEach(item => {
             const monthsCount = Object.keys(item.monthly || {}).length;
             if (monthsCount > maxMonths) maxMonths = monthsCount;
        });
    });
    metrics.push(this.createMetric(
        'm_horizon', 'DEBT', 'EMI Horizon', maxMonths, 'months',
        maxMonths < 12 ? 'GREEN' : 'YELLOW',
        'Longest remaining debt duration.',
        'Max remaining EMI months'
    ));
    
    // 7. High Interest
    const highInterest = liabilities.filter(l => l.type === 'CREDIT_CARD' || l.type === 'PERSONAL_LOAN')
        .reduce((sum, l) => sum + this.getLiabilityOutstanding(l), 0);
    const totalDebt = liabilities.reduce((sum, l) => sum + this.getLiabilityOutstanding(l), 0);
    const highIntRatio = totalDebt > 0 ? (highInterest / totalDebt) * 100 : 0;
    metrics.push(this.createMetric(
        'm_high_int', 'DEBT', 'High-Interest Debt', highIntRatio, 'percent',
        highIntRatio === 0 ? 'GREEN' : (highIntRatio < 20 ? 'YELLOW' : 'RED'),
        'Debt with likely high interest (CC/PL).',
        'High Interest / Total Debt'
    ));

    // --- LIQUIDITY ---
    // 8. Emergency Coverage
    const monthlyNeeds = totalNeeds / 12;
    const coverage = monthlyNeeds > 0 ? (totalSav / monthlyNeeds) : 0;
    metrics.push(this.createMetric(
        'm_coverage', 'LIQUIDITY', 'Emergency Fund', coverage, 'months',
        coverage >= 6 ? 'GREEN' : (coverage >= 3 ? 'YELLOW' : 'RED'),
        'Months of expenses covered by savings.',
        'Liquid Savings / Monthly Needs'
    ));

    // 9. Liquidity Ratio
    const totalAssets = totalSav + totalInv; 
    const liqRatio = totalAssets > 0 ? (totalSav / totalAssets) * 100 : 0;
    metrics.push(this.createMetric(
        'm_liq_ratio', 'LIQUIDITY', 'Liquidity Ratio', liqRatio, 'percent',
        liqRatio >= 15 ? 'GREEN' : 'YELLOW',
        'Portion of assets in cash/liquid.',
        'Liquid / Total Assets'
    ));

    // --- WEALTH ---
    // 10. Net Worth
    const netWorth = totalAssets - totalDebt;
    metrics.push(this.createMetric(
        'm_nw', 'WEALTH', 'Net Worth (Proj)', netWorth, 'currency',
        netWorth > 0 ? 'GREEN' : 'RED',
        'Projected Assets - Liabilities.',
        'Assets - Liabilities'
    ));

    // 11. Consistency
    let investedMonths = 0;
    for(let i=0; i<12; i++) {
        if(this.txnService.getTotalForMonth('INVESTMENTS', i) > 0) investedMonths++;
    }
    metrics.push(this.createMetric(
        'm_consist', 'WEALTH', 'Inv. Consistency', investedMonths, 'text',
        investedMonths === 12 ? 'GREEN' : (investedMonths >= 9 ? 'YELLOW' : 'RED'),
        'Months with investment contributions.',
        investedMonths + ' / 12 months'
    ));

    // 12. Asset Allocation
    const equityPct = totalAssets > 0 ? (totalInv / totalAssets) * 100 : 0;
    metrics.push(this.createMetric(
        'm_alloc', 'WEALTH', 'Equity Allocation', equityPct, 'percent',
        (equityPct >= 60 && equityPct <= 80) ? 'GREEN' : 'YELLOW',
        'Percentage of assets in Equity (Investments).',
        'Investments / Total Assets'
    ));
    
    // 13. Goal Funding
    const goals = this.goalService.getAll();
    let goalRatioSum = 0;
    goals.forEach(g => {
        const projected = g.currentValue + (g.monthlySIP * 12);
        const ratio = g.targetAmount > 0 ? (projected / g.targetAmount) * 100 : 0;
        goalRatioSum += Math.min(ratio, 100);
    });
    const avgGoalFunding = goals.length > 0 ? (goalRatioSum / goals.length) : 0;
    metrics.push(this.createMetric(
        'm_goal', 'WEALTH', 'Avg Goal Funding', avgGoalFunding, 'percent',
        avgGoalFunding >= 80 ? 'GREEN' : (avgGoalFunding >= 50 ? 'YELLOW' : 'RED'),
        'Average progress towards goal targets.',
        '(Saved + SIP) / Target'
    ));

    // --- BEHAVIOR ---
    // 14. Wants Leakage (YTD)
    const actualWantsYTD = this.getCategoryActualYTD('WANTS', currentMonth);
    const plannedWantsYTD = this.getCategoryPlannedYTD('WANTS', currentMonth);
    const leakage = plannedWantsYTD > 0 ? (actualWantsYTD / plannedWantsYTD) * 100 : (actualWantsYTD > 0 ? 100 : 0);
    metrics.push(this.createMetric(
        'm_leakage', 'BEHAVIOR', 'Wants Leakage', leakage, 'percent',
        leakage <= 100 ? 'GREEN' : (leakage <= 110 ? 'YELLOW' : 'RED'),
        'Spending on wants vs budget.',
        'Actual Wants / Planned'
    ));

    // 15. Budget Drift
    const drift = this.calculateBudgetDrift(currentMonth);
    metrics.push(this.createMetric(
        'm_drift', 'BEHAVIOR', 'Budget Drift', drift, 'percent',
        drift < 10 ? 'GREEN' : (drift < 20 ? 'YELLOW' : 'RED'),
        'Deviation from plan across categories.',
        '|Actual - Plan| / Plan'
    ));

    // 16. Flexibility
    const monthlyLiability = totalLiability / 12; // Avg
    const flexibleIncome = income - (monthlyNeeds + monthlyLiability);
    const flexIndex = income > 0 ? (flexibleIncome / income) * 100 : 0;
    metrics.push(this.createMetric(
        'm_flex', 'BEHAVIOR', 'Flexibility Index', flexIndex, 'percent',
        flexIndex > 20 ? 'GREEN' : (flexIndex > 10 ? 'YELLOW' : 'RED'),
        'Income remaining after needs & debt.',
        '(Inc - Needs - EMIs) / Inc'
    ));

    // --- ADVANCED ---
    // 17. Strategy
    const strategy = highIntRatio > 50 ? 'Avalanche' : 'Snowball';
    metrics.push(this.createMetric(
        'm_strat', 'ADVANCED', 'Strategy Rec.', strategy, 'text',
        'GREEN',
        'Recommended payoff strategy.',
        'High Int > 50% ? Avalanche'
    ));

    // 18. FIRE
    const annualExp = totalNeeds + totalWants;
    const fireTarget = annualExp * 25;
    const fireProgress = fireTarget > 0 ? (netWorth / fireTarget) * 100 : 0;
    metrics.push(this.createMetric(
        'm_fire', 'ADVANCED', 'FIRE Progress', fireProgress, 'percent',
        fireProgress > 10 ? 'GREEN' : (fireProgress > 5 ? 'YELLOW' : 'RED'),
        'Progress to Financial Independence.',
        'Net Worth / 25x Expenses'
    ));

    return metrics;
  }

  private createMetric(id: string, section: HealthSection, name: string, value: number|string, type: 'currency'|'percent'|'months'|'text', status: HealthStatus, tooltip: string, formula: string): HealthMetric {
    let fmt = '';
    if (typeof value === 'number') {
        if (type === 'currency') fmt = '₹' + Math.round(value).toLocaleString();
        else if (type === 'percent') fmt = value.toFixed(1) + '%';
        else if (type === 'months') fmt = value.toFixed(1) + ' m';
        else fmt = value.toString();
    } else {
        fmt = value;
    }

    return { id, section, name, value, formattedValue: fmt, unit: type, status, tooltip, formula };
  }

  private getCategoryAnnualTotal(cat: Category): number {
    let sum = 0;
    for(let i=0; i<12; i++) {
        sum += this.txnService.getTotalForMonth(cat, i);
    }
    return sum;
  }

  private getLiabilityAnnualTotal(l: Liability): number {
      return l.items.reduce((s, item) => {
          // Sum values in monthly record
          return s + Object.values(item.monthly || {}).reduce((a,b)=>a+b, 0);
      }, 0);
  }

  private getLiabilityOutstanding(l: Liability): number {
      return this.getLiabilityAnnualTotal(l);
  }

  private getCategoryActualYTD(cat: Category, currentMonthIdx: number): number {
      let sum = 0;
      for(let i=0; i<=currentMonthIdx; i++) {
          sum += this.txnService.getActualTotalForMonth(cat, i);
      }
      return sum;
  }

  private getCategoryPlannedYTD(cat: Category, currentMonthIdx: number): number {
      let sum = 0;
      for(let i=0; i<=currentMonthIdx; i++) {
          sum += this.txnService.getTotalForMonth(cat, i);
      }
      return sum;
  }

  private calculateBudgetDrift(monthIdx: number): number {
      let totalPlan = 0;
      let totalDiff = 0;
      const cats: Category[] = ['NEEDS', 'WANTS', 'INVESTMENTS', 'EMERGENCY'];
      cats.forEach(c => {
          const plan = this.getCategoryPlannedYTD(c, monthIdx);
          const act = this.getCategoryActualYTD(c, monthIdx);
          totalPlan += plan;
          totalDiff += Math.abs(act - plan);
      });
      return totalPlan > 0 ? (totalDiff / totalPlan) * 100 : 0;
  }
}
