import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinancialHealthService, HealthMetric, HealthSection } from '../../core/services/financial-health.service';
import { YearService } from '../../core/services/year.service';

@Component({
  selector: 'app-financial-health',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './financial-health.component.html',
  styleUrl: './financial-health.component.css'
})
export class FinancialHealthComponent implements OnInit {
  private service = inject(FinancialHealthService);
  private yearService = inject(YearService);
  
  metrics: HealthMetric[] = [];
  sections: HealthSection[] = ['CASHFLOW', 'DEBT', 'LIQUIDITY', 'WEALTH', 'BEHAVIOR', 'ADVANCED'];
  
  // Collapse state
  collapsed: Record<HealthSection, boolean> = {
      CASHFLOW: false,
      DEBT: false,
      LIQUIDITY: false,
      WEALTH: false,
      BEHAVIOR: false,
      ADVANCED: false
  };

  ngOnInit(): void {
    this.yearService.currentYear$.subscribe(() => {
        this.metrics = this.service.getMetrics();
    });
  }

  getMetricsFor(section: HealthSection): HealthMetric[] {
      return this.metrics.filter(m => m.section === section);
  }

  toggle(section: HealthSection): void {
      this.collapsed[section] = !this.collapsed[section];
  }
}
