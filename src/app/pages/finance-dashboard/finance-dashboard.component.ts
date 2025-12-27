import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AllocationTableComponent } from '../../components/allocation-table/allocation-table.component';
import { ChartsComponent } from '../../components/charts/charts.component';
import { MetricsCardsComponent } from '../../components/metrics-cards/metrics-cards.component';
import { FinancialHealthComponent } from '../../components/financial-health/financial-health.component';
import { FiveYearOverviewComponent } from '../five-year-overview/five-year-overview.component';
import { BudgetConfigService } from '../../core/services/budget-config.service';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { FINANCE_2026 } from '../../data/finance-2026';
import { Category } from '../../core/models/finance.model';
import { LiabilityService } from '../../core/services/liability.service';
import { YearService } from '../../core/services/year.service';

@Component({
  selector: 'app-finance-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AllocationTableComponent,
    ChartsComponent,
    MetricsCardsComponent,
    FinancialHealthComponent,
    FiveYearOverviewComponent
  ],
  templateUrl: './finance-dashboard.component.html',
  styleUrl: './finance-dashboard.component.css'
})
export class FinanceDashboardComponent implements OnInit {
  private readonly budgetConfigService = inject(BudgetConfigService);
  private readonly transactionService = inject(CategoryTransactionService);
  private readonly liabilityService = inject(LiabilityService);
  private readonly yearService = inject(YearService);

  data = FINANCE_2026; 

  readonly categories: readonly Category[] = ['NEEDS', 'WANTS', 'INVESTMENTS', 'EMERGENCY'];

  monthlyIncome = 0;
  budgetPercent: Record<Category, number> = {
    NEEDS: 0, WANTS: 0, INVESTMENTS: 0, EMERGENCY: 0
  };

  /** Chart Data */
  totalPlanned: number[] = [];
  totalActual: number[] = [];

  showBudgetModal = false;
  tempIncome = 0;
  tempBudgetPercent: Record<Category, number> = {
    NEEDS: 0, WANTS: 0, INVESTMENTS: 0, EMERGENCY: 0
  };
  
  viewMode: 'YEAR' | 'OVERVIEW' = 'YEAR';
  currentYear$ = this.yearService.currentYear$;

  ngOnInit(): void {
    this.yearService.currentYear$.subscribe(() => {
        this.loadBudgetConfig();
        this.calculateCharts();
    });
  }

  calculateCharts(): void {
    const planned = Array(12).fill(0);
    const actual = Array(12).fill(0);

    this.categories.forEach(cat => {
      for (let i = 0; i < 12; i++) {
        const txnPlanned = this.transactionService.getTotalForMonth(cat, i);
        const txnActual = this.transactionService.getActualTotalForMonth(cat, i);
        const liabilityTotal = this.liabilityService.getCategoryTotal(cat, i);

        planned[i] += txnPlanned + liabilityTotal;
        actual[i] += txnActual + liabilityTotal; 
      }
    });

    this.totalPlanned = planned;
    this.totalActual = actual;
  }

  private loadBudgetConfig(): void {
    const config = this.budgetConfigService.load();
    this.monthlyIncome = config.monthlyIncome;
    this.budgetPercent = { ...config.budgetPercent };
  }

  openBudgetConfig(): void {
    this.tempIncome = this.monthlyIncome;
    this.tempBudgetPercent = { ...this.budgetPercent };
    this.showBudgetModal = true;
  }

  closeBudgetConfig(): void {
    this.showBudgetModal = false;
  }

  saveBudgetConfig(): void {
    this.monthlyIncome = this.tempIncome;
    this.budgetPercent = { ...this.tempBudgetPercent };

    this.budgetConfigService.save({
      monthlyIncome: this.monthlyIncome,
      budgetPercent: this.budgetPercent
    });

    this.showBudgetModal = false;
  }

  getTempBudgetPercent(category: Category): number {
    return this.tempBudgetPercent[category];
  }

  setTempBudgetPercent(category: Category, value: number): void {
    this.tempBudgetPercent[category] = value;
  }
  
  setView(mode: 'YEAR' | 'OVERVIEW') {
      this.viewMode = mode;
  }
}

