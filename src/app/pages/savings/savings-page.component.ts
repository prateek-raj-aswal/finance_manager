import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlannedTransactionsTableComponent } from '../../components/planned-transactions-table/planned-transactions-table.component';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { ChartsComponent } from '../../components/charts/charts.component';

/**
 * Savings/Emergency category page.
 * Manages all planned EMERGENCY/Savings transactions.
 */
@Component({
  selector: 'app-savings-page',
  standalone: true,
  imports: [CommonModule, PlannedTransactionsTableComponent, ChartsComponent],
  template: `
    <div class="category-page">
      <div class="page-header">
        <h1>💰 Savings</h1>
        <p class="subtitle">Emergency fund & liquidity: liquid funds, savings accounts</p>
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
          [title]="'Savings: Planned vs Actual'" 
          [plannedData]="plannedData" 
          [actualData]="actualData">
        </app-charts>
      </div>

      <div class="panel">
        <app-planned-transactions-table
          [category]="'EMERGENCY'"
          [title]="'Savings – Planned Transactions'"
          (transactionsChanged)="onTransactionsChanged()">
        </app-planned-transactions-table>
      </div>
    </div>
  `,
  styleUrl: './category-page.styles.css'
})
export class SavingsPageComponent implements OnInit {
  private readonly transactionService = inject(CategoryTransactionService);
  
  plannedData: number[] = [];
  actualData: number[] = [];

  ngOnInit(): void {
    this.refreshCharts();
  }

  getMonthlyAverage(): number {
    let total = 0;
    for (let i = 0; i < 12; i++) {
      total += this.transactionService.getTotalForMonth('EMERGENCY', i);
    }
    return total / 12;
  }

  getYearlyTotal(): number {
    let total = 0;
    for (let i = 0; i < 12; i++) {
      total += this.transactionService.getTotalForMonth('EMERGENCY', i);
    }
    return total;
  }

  getTransactionCount(): number {
    return this.transactionService.getAll('EMERGENCY').length;
  }

  onTransactionsChanged(): void {
    this.refreshCharts();
  }
  
  refreshCharts(): void {
    const planned = [];
    const actual = [];
    for (let i = 0; i < 12; i++) {
      planned.push(this.transactionService.getTotalForMonth('EMERGENCY', i));
      actual.push(this.transactionService.getActualTotalForMonth('EMERGENCY', i));
    }
    this.plannedData = planned;
    this.actualData = actual;
  }
}
