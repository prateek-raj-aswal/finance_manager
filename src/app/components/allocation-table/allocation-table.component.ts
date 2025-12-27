import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinanceYear, Category, MonthIndex } from '../../core/models/finance.model';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { LiabilityService } from '../../core/services/liability.service';

@Component({
  selector: 'app-allocation-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './allocation-table.component.html',
  styleUrl: './allocation-table.component.css'
})
export class AllocationTableComponent {
  private readonly transactionService = inject(CategoryTransactionService);
  private readonly liabilityService = inject(LiabilityService);

  @Input() data!: FinanceYear;
  @Input() monthlyIncome!: number;
  @Input() budgetPercent!: Record<Category, number>;

  readonly months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  readonly categories: Category[] = ['NEEDS', 'WANTS', 'INVESTMENTS', 'EMERGENCY'];

  /**
   * Calculates the expected (planned) amount for a category in a given month.
   * Derived from CategoryTransactionService + LiabilityService.
   */
  expectedAmount(category: Category, monthIndex: number): number {
    return this.transactionService.getTotalForMonth(category, monthIndex) + 
           this.liabilityService.getCategoryTotal(category, monthIndex);
  }

  /**
   * Calculates the expected percentage of monthly income for a category × month.
   * Formula: (expectedAmount / monthlyIncome) * 100
   */
  expectedPercent(category: Category, monthIndex: number): number {
    if (!this.monthlyIncome) return 0;
    return (this.expectedAmount(category, monthIndex) / this.monthlyIncome) * 100;
  }

  /**
   * Retrieves the actual amount spent for a category in a given month.
   * Derived from CategoryTransactionService actuals + LiabilityService (assumed mandatory).
   */
  actualSpent(category: Category, monthIndex: number): number {
    return this.transactionService.getActualTotalForMonth(category, monthIndex) +
           this.liabilityService.getCategoryTotal(category, monthIndex);
  }

  /**
   * Determines if spending exceeds the budget percentage for warning styling.
   */
  isOverBudget(category: Category, monthIndex: number): boolean {
    const budgetLimit = this.budgetPercent[category];
    return this.expectedPercent(category, monthIndex) > budgetLimit;
  }
}

