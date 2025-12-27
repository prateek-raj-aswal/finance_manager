import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BudgetConfigService } from '../../core/services/budget-config.service';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { LiabilityService } from '../../core/services/liability.service';

@Component({
  selector: 'app-metrics-cards',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './metrics-cards.component.html',
  styleUrl: './metrics-cards.component.css'
})
export class MetricsCardsComponent implements OnInit {
  private budgetService = inject(BudgetConfigService);
  private transactionService = inject(CategoryTransactionService);
  private liabilityService = inject(LiabilityService);

  avgNeedsPercent = 0;
  peakNeedsMonth = '';
  peakNeedsPercent = 0;
  savingsRate = 0;
  investmentConsistency = '0 / 12';

  private readonly months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  ngOnInit(): void {
    this.calculateMetrics();
  }

  calculateMetrics(): void {
    const config = this.budgetService.load();
    const annualIncome = config.monthlyIncome * 12;

    // 1. Avg Needs %
    let totalNeeds = 0;
    const monthlyNeeds = new Array(12).fill(0);
    
    for (let i = 0; i < 12; i++) {
      const mVal = this.transactionService.getTotalForMonth('NEEDS', i) + 
                   this.liabilityService.getCategoryTotal('NEEDS', i);
      monthlyNeeds[i] = mVal;
      totalNeeds += mVal;
    }

    this.avgNeedsPercent = (totalNeeds / annualIncome) * 100;

    // 2. Peak Needs Month
    let maxVal = -1;
    let maxIdx = -1;
    monthlyNeeds.forEach((val, idx) => {
      if (val > maxVal) {
        maxVal = val;
        maxIdx = idx;
      }
    });
    this.peakNeedsMonth = this.months[maxIdx];
    this.peakNeedsPercent = (maxVal / config.monthlyIncome) * 100;

    // 3. Savings Rate (Inv + Emergency)
    let totalSavings = 0;
    let monthsinvested = 0;

    for (let i = 0; i < 12; i++) {
      const inv = this.transactionService.getTotalForMonth('INVESTMENTS', i);
      const sav = this.transactionService.getTotalForMonth('EMERGENCY', i);
      totalSavings += inv + sav;
      if (inv > 0) monthsinvested++;
    }

    this.savingsRate = (totalSavings / annualIncome) * 100;

    // 4. Consistency
    this.investmentConsistency = `${monthsinvested} / 12`;
  }
}
