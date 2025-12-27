import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlannedTransactionsTableComponent } from '../../components/planned-transactions-table/planned-transactions-table.component';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { ChartsComponent } from '../../components/charts/charts.component';

/**
 * Investments category page.
 * Manages all planned INVESTMENTS transactions.
 */
@Component({
  selector: 'app-investments-page',
  standalone: true,
  imports: [CommonModule, PlannedTransactionsTableComponent, ChartsComponent],
  template: `
    <div class="category-page">
      <div class="page-header">
        <h1>📈 Investments</h1>
        <p class="subtitle">Wealth building: mutual funds, stocks, SIPs</p>
      </div>

      <div class="summary-cards">
        <div class="summary-card">
          <span class="label">Monthly Average</span>
          <span class="value">₹{{ getMonthlyAverage() | number:'1.0-0' }}</span>
        </div>
        <div class="summary-card">
          <span class="label">Yearly Total</span>
          <span class="value">₹{{ getYearlyTotal() | number:'1.0-0' }}</span>
        </div>
        <div class="summary-card">
          <span class="label">Transactions</span>
          <span class="value">{{ getTransactionCount() }}</span>
        </div>
      </div>
      
      <div class="panel chart-panel">
        <app-charts 
          [title]="'Investments: Planned vs Actual'" 
          [plannedData]="plannedData" 
          [actualData]="actualData">
        </app-charts>
      </div>

      <div class="panel">
        <app-planned-transactions-table
          [category]="'INVESTMENTS'"
          [title]="'Investments – Planned Transactions'"
          (transactionsChanged)="onTransactionsChanged()">
        </app-planned-transactions-table>
      </div>
    </div>
  `,
  styleUrl: './category-page.styles.css'
})
export class InvestmentsPageComponent implements OnInit {
  private readonly transactionService = inject(CategoryTransactionService);
  
  plannedData: number[] = [];
  actualData: number[] = [];

  ngOnInit(): void {
    this.refreshCharts();
  }

  getMonthlyAverage(): number {
    let total = 0;
    for (let i = 0; i < 12; i++) {
      total += this.transactionService.getTotalForMonth('INVESTMENTS', i);
    }
    return total / 12;
  }

  getYearlyTotal(): number {
    let total = 0;
    for (let i = 0; i < 12; i++) {
      total += this.transactionService.getTotalForMonth('INVESTMENTS', i);
    }
    return total;
  }

  getTransactionCount(): number {
    return this.transactionService.getAll('INVESTMENTS').length;
  }

  onTransactionsChanged(): void {
    this.refreshCharts();
  }
  
  refreshCharts(): void {
    const planned = [];
    const actual = [];
    for (let i = 0; i < 12; i++) {
      planned.push(this.transactionService.getTotalForMonth('INVESTMENTS', i));
      actual.push(this.transactionService.getActualTotalForMonth('INVESTMENTS', i));
    }
    this.plannedData = planned;
    this.actualData = actual;
  }
}
