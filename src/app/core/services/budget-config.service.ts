import { Injectable, inject } from '@angular/core';
import { Category } from '../models/finance.model';
import { YearService } from './year.service';

/**
 * Budget configuration data structure.
 * This is what gets persisted to storage.
 */
export interface BudgetConfig {
  monthlyIncome: number;
  budgetPercent: Record<Category, number>;
}

const LEGACY_KEY = 'finance_budget_config';

@Injectable({
  providedIn: 'root'
})
export class BudgetConfigService {
  private yearService = inject(YearService);

  /**
   * Default budget configuration.
   * Used when no persisted config exists.
   */
  private readonly defaultConfig: BudgetConfig = {
    monthlyIncome: 145000,
    budgetPercent: {
      NEEDS: 50,
      WANTS: 15,
      INVESTMENTS: 25,
      EMERGENCY: 10
    }
  };

  private getKey(year: number): string {
      return `finance_budget_config_${year}`;
  }

  /**
   * Loads budget configuration from storage depending on current year.
   * Falls back to default config if not found or invalid.
   */
  load(): BudgetConfig {
    const year = this.yearService.currentYear;
    try {
      const key = this.getKey(year);
      const stored = localStorage.getItem(key);
      if (stored) {
          const parsed = JSON.parse(stored);
          if (this.isValidConfig(parsed)) return parsed as BudgetConfig;
      }
      
      // Fallback / Migration
      if (year === 2026) {
          // Check legacy
          const legacy = localStorage.getItem(LEGACY_KEY);
          if (legacy) {
              const parsed = JSON.parse(legacy);
              if (this.isValidConfig(parsed)) {
                   this.save(parsed); // Migrate to 2026 key
                   return parsed as BudgetConfig;
              }
          }
      } else {
          // Future year? Copy previous or Default.
          const prevKey = this.getKey(year - 1);
          const prev = localStorage.getItem(prevKey);
          if (prev) {
             const parsed = JSON.parse(prev);
             // Maybe increase income by 5%? No, just copy.
             return parsed as BudgetConfig;
          }
      }

      return this.getDefaultConfig();
    } catch (error) {
      console.error('Error loading budget config:', error);
      return this.getDefaultConfig();
    }
  }

  /**
   * Saves budget configuration to storage for current year.
   */
  save(config: BudgetConfig): boolean {
    const year = this.yearService.currentYear;
    try {
      const json = JSON.stringify(config, null, 2);
      localStorage.setItem(this.getKey(year), json);
      return true;
    } catch (error) {
      console.error('Error saving budget config:', error);
      return false;
    }
  }

  /**
   * Returns a deep copy of the default configuration.
   */
  getDefaultConfig(): BudgetConfig {
    return {
      monthlyIncome: this.defaultConfig.monthlyIncome,
      budgetPercent: { ...this.defaultConfig.budgetPercent }
    };
  }

  /**
   * Validates that a parsed object has the required structure.
   */
  private isValidConfig(obj: Partial<BudgetConfig>): obj is BudgetConfig {
    if (typeof obj.monthlyIncome !== 'number') return false;
    if (!obj.budgetPercent) return false;

    const categories: Category[] = ['NEEDS', 'WANTS', 'INVESTMENTS', 'EMERGENCY'];
    return categories.every(cat => 
      typeof obj.budgetPercent![cat] === 'number'
    );
  }

  /**
   * Clears persisted configuration (useful for testing/reset).
   */
  clear(): void {
    const year = this.yearService.currentYear;
    localStorage.removeItem(this.getKey(year));
    if (year === 2026) localStorage.removeItem(LEGACY_KEY);
  }

  seedConfig(data: BudgetConfig): void {
    if (this.yearService.currentYear !== 2026) return;
    
    // Check if 2026 exists
    const key = this.getKey(2026);
    if (localStorage.getItem(key)) return;
    
    // Check legacy
    if (localStorage.getItem(LEGACY_KEY)) return;

    if (!this.isValidConfig(data)) return;
    this.save(data);
  }
}
