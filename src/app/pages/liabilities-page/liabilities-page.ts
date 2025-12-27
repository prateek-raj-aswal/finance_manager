import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LiabilityService } from '../../core/services/liability.service';
import { Liability, LiabilityItem } from '../../core/models/finance.model';
import { YearService } from '../../core/services/year.service';

@Component({
  selector: 'app-liabilities-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './liabilities-page.html',
  styleUrl: './liabilities-page.css'
})
export class LiabilitiesPage implements OnInit {
  private service = inject(LiabilityService);
  private yearService = inject(YearService);
  
  liabilities: Liability[] = [];
  months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  ngOnInit(): void {
    this.yearService.currentYear$.subscribe(() => {
        this.liabilities = this.service.getAll();
    });
  }

  toggleCollapse(l: Liability): void {
    l.isCollapsed = !l.isCollapsed;
  }

  getLiabilityTotal(l: Liability): number {
    return l.items.reduce((sum, item) => {
        const itemValues = Object.values(item.monthly || {});
        return sum + itemValues.reduce((a, b) => a + b, 0);
    }, 0);
  }

  getMonthlyTotal(l: Liability, monthKey: string): number {
      return l.items.reduce((sum, item) => sum + (item.monthly?.[monthKey] || 0), 0);
  }

  updateItemAmount(l: Liability, item: LiabilityItem, monthKey: string, val: number): void {
      if (!item.monthly) item.monthly = {};
      item.monthly[monthKey] = val;
      this.service.update(l);
  }

  addSubItem(l: Liability): void {
      const name = prompt("Enter sub-item name:");
      if (!name) return;
      if (!l.items) l.items = [];
      l.items.push({ name, monthly: {} });
      this.service.update(l);
  }
}
