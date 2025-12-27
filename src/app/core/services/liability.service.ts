import { Injectable, inject } from '@angular/core';
import { Liability, Category } from '../models/finance.model';
import { YearService } from './year.service';

@Injectable({
  providedIn: 'root'
})
export class LiabilityService {
  private yearService = inject(YearService);
  
  private liabilities: Liability[] = [];
  private loadedYear: number | null = null;
  private readonly LEGACY_KEY = 'finance_liabilities';

  private getKey(year: number): string {
      return `finance_liabilities_${year}`;
  }

  private load(): void {
    const year = this.yearService.currentYear;
    if (this.loadedYear === year) return;

    this.liabilities = [];
    try {
      const key = this.getKey(year);
      const stored = localStorage.getItem(key);
      if (stored) {
        this.liabilities = JSON.parse(stored);
      } else {
         // Fallback / Migration logic
         if (year === 2026) {
             const legacy = localStorage.getItem(this.LEGACY_KEY);
             if (legacy) {
                 this.liabilities = JSON.parse(legacy);
                 this.save(); // migrate
             }
         } else {
             // Future Year: Clone from Previous Year
             const prevKey = this.getKey(year - 1);
             const prev = localStorage.getItem(prevKey);
             if (prev) {
                 this.liabilities = JSON.parse(prev);
                 this.save();
             }
         }
      }
    } catch (e) {
      console.error('Error loading liabilities', e);
    }
    this.loadedYear = year;
  }

  private save(): void {
    const year = this.yearService.currentYear;
    localStorage.setItem(this.getKey(year), JSON.stringify(this.liabilities));
  }

  getAll(): Liability[] {
    this.load();
    return this.liabilities;
  }

  /**
   * Seeds data from JSON if storage is empty.
   */
  seed(data: any): void {
    if (this.yearService.currentYear !== 2026) return;
    
    // Check if 2026 exists
    const key = this.getKey(2026);
    if (localStorage.getItem(key)) return;

    if (data && data.liabilities) {
      this.liabilities = data.liabilities;
      this.save();
      this.loadedYear = 2026;
    }
  }

  /**
   * Calculates total payment for a specific liability in a given month.
   */
  getLiabilityTotal(liabilityId: string, monthIndex: number): number {
    this.load();
    const liability = this.liabilities.find(l => l.id === liabilityId);
    if (!liability) return 0;
    
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const monthKey = months[monthIndex];

    return liability.items.reduce((sum, item) => {
      return sum + (item.monthly?.[monthKey] || 0); 
    }, 0);
  }

  /**
   * Calculates total payment for ALL liabilities linked to a category for a given month.
   */
  getCategoryTotal(category: Category, monthIndex: number): number {
    this.load();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const monthKey = months[monthIndex];

    return this.liabilities
      .filter(l => l.linkedCategory === category && l.countInBudget)
      .reduce((total, liability) => {
        const liabilityTotal = liability.items.reduce((sum, item) => {
             return sum + (item.monthly?.[monthKey] || 0);
        }, 0);
        return total + liabilityTotal;
      }, 0);
  }

  update(liability: Liability): void {
      this.load();
      const index = this.liabilities.findIndex(l => l.id === liability.id);
      if (index !== -1) {
          this.liabilities[index] = liability;
          this.save();
      }
  }
}
