import { Injectable, inject } from '@angular/core';
import { Category, CategoryTransaction, MonthlyAmounts, DEFAULT_TRANSACTIONS, ActualTransaction } from '../models/finance.model';
import { YearService } from './year.service';

@Injectable({
  providedIn: 'root'
})
export class CategoryTransactionService {
  private yearService = inject(YearService);
  
  // Cache key: "CATEGORY_YEAR" -> Transaction[]
  private cache: Map<string, CategoryTransaction[]> = new Map();
  // Cache key: "CATEGORY_YEAR" -> ActualTransaction[]
  private actualsCache: Map<string, ActualTransaction[]> = new Map();
  
  private loaded: Set<string> = new Set();
  private actualsLoaded: Set<string> = new Set();

  // --- Storage Key Helpers ---
  private getStorageKey(category: Category, year: number): string {
    return `finance_${category.toLowerCase()}_transactions_${year}`;
  }

  private getLegacyStorageKey(category: Category): string {
    return `finance_${category.toLowerCase()}_transactions`;
  }

  private getActualsStorageKey(category: Category, year: number): string {
    return `finance_${category.toLowerCase()}_actuals_${year}`;
  }

  private getLegacyActualsStorageKey(category: Category): string {
    return `finance_${category.toLowerCase()}_actuals`;
  }

  private generateId(category: Category): string {
    return `${category.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateDeterministicId(category: Category, name: string): string {
    return `${category.toLowerCase()}_${name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '').toLowerCase()}`;
  }

  private getCacheKey(category: Category): string {
      return `${category}_${this.yearService.currentYear}`;
  }

  // --- Load / Save ---

  private loadFromStorage(category: Category): void {
    const year = this.yearService.currentYear;
    const cacheKey = `${category}_${year}`;
    if (this.loaded.has(cacheKey)) return;

    try {
      const key = this.getStorageKey(category, year);
      const stored = localStorage.getItem(key);
      
      if (stored) {
        const parsed = JSON.parse(stored) as CategoryTransaction[];
        if (Array.isArray(parsed)) {
          this.cache.set(cacheKey, parsed);
        } else {
          this.cache.set(cacheKey, []);
        }
      } else if (year === 2026) {
        // Migration: Check legacy
        const legacyKey = this.getLegacyStorageKey(category);
        const legacyStored = localStorage.getItem(legacyKey);
        if (legacyStored) {
          const parsed = JSON.parse(legacyStored);
          this.cache.set(cacheKey, parsed);
          this.saveToStorage(category); // Migrate
        } else {
          this.initializeDefaults(category);
        }
      } else {
        // Future years: Empty by default
        this.cache.set(cacheKey, []);
      }
      this.loaded.add(cacheKey);
    } catch (error) {
      console.error(`Error loading ${category} transactions for ${year}:`, error);
      this.cache.set(cacheKey, []);
      this.loaded.add(cacheKey);
    }
  }

  private loadActualsFromStorage(category: Category): void {
    const year = this.yearService.currentYear;
    const cacheKey = `${category}_${year}`;
    if (this.actualsLoaded.has(cacheKey)) return;

    try {
      const key = this.getActualsStorageKey(category, year);
      const stored = localStorage.getItem(key);
      if (stored) {
        this.actualsCache.set(cacheKey, JSON.parse(stored));
      } else if (year === 2026) {
        const legacyKey = this.getLegacyActualsStorageKey(category);
        const legacyStored = localStorage.getItem(legacyKey);
        if (legacyStored) {
          this.actualsCache.set(cacheKey, JSON.parse(legacyStored));
          this.saveActualsToStorage(category);
        } else {
          this.actualsCache.set(cacheKey, []);
        }
      } else {
        this.actualsCache.set(cacheKey, []);
      }
      this.actualsLoaded.add(cacheKey);
    } catch (error) {
       console.error(`Error loading actuals ${category} ${year}`, error);
       this.actualsCache.set(cacheKey, []);
       this.actualsLoaded.add(cacheKey);
    }
  }

  private saveToStorage(category: Category): void {
    const year = this.yearService.currentYear;
    const cacheKey = `${category}_${year}`;
    const data = this.cache.get(cacheKey) || [];
    localStorage.setItem(this.getStorageKey(category, year), JSON.stringify(data));
  }

  private saveActualsToStorage(category: Category): void {
    const year = this.yearService.currentYear;
    const cacheKey = `${category}_${year}`;
    const data = this.actualsCache.get(cacheKey) || [];
    localStorage.setItem(this.getActualsStorageKey(category, year), JSON.stringify(data));
  }

  // --- Seed Data ---

  seedData(data: Record<Category, any>): void {
      if (this.yearService.currentYear !== 2026) return;
      
      const categories: Category[] = ['NEEDS', 'WANTS', 'INVESTMENTS', 'EMERGENCY'];
      categories.forEach(cat => {
          this.loadFromStorage(cat); 
          
          const key = this.getStorageKey(cat, 2026);
          if (localStorage.getItem(key)) return; 
          
          const jsonEntry = data[cat];
          if (!jsonEntry) return;

          let transactions: CategoryTransaction[] = [];
           if (cat === 'NEEDS' || cat === 'WANTS') {
            const list = jsonEntry.transactions || [];
            transactions = list.map((t: any) => ({
              id: this.generateDeterministicId(cat, t.name),
              name: t.name,
              amounts: this.mapMonthlyObject(t.monthly)
            }));
          } else if (cat === 'INVESTMENTS') {
            const funds = jsonEntry.funds || [];
            transactions = funds.map((f: any) => ({
              id: this.generateDeterministicId(cat, f.fundName),
              name: f.fundName, 
              amounts: this.createUniformAmounts(f.sip)
            }));
          } else if (cat === 'EMERGENCY') { 
             const items = jsonEntry.items || [];
             transactions = items.map((item: any) => ({
               id: this.generateDeterministicId(cat, item.name),
               name: item.name,
               amounts: this.createUniformAmounts(item.monthly)
             }));
          }
          
          const cacheKey = `${cat}_2026`;
          this.cache.set(cacheKey, transactions);
          this.saveToStorage(cat);
          this.loaded.add(cacheKey);
      });
  }

  private mapMonthlyObject(monthly: any): MonthlyAmounts {
    const m = monthly || {};
    return [
      m.JAN || 0, m.FEB || 0, m.MAR || 0, m.APR || 0,
      m.MAY || 0, m.JUN || 0, m.JUL || 0, m.AUG || 0,
      m.SEP || 0, m.OCT || 0, m.NOV || 0, m.DEC || 0
    ];
  }
  
  private initializeDefaults(category: Category): void {
      const defaults = DEFAULT_TRANSACTIONS[category] || [];
      const transactions: CategoryTransaction[] = defaults.map(t => ({
        id: this.generateDeterministicId(category, t.name),
        name: t.name,
        amounts: [...t.amounts] as MonthlyAmounts
      }));
      const cacheKey = `${category}_${this.yearService.currentYear}`;
      this.cache.set(cacheKey, transactions);
      this.saveToStorage(category);
  }
  
  private createUniformAmounts(amount: number): MonthlyAmounts {
    const val = amount || 0;
    return [val, val, val, val, val, val, val, val, val, val, val, val];
  }

  // --- Public API ---
  
  getAll(category: Category): CategoryTransaction[] {
    this.loadFromStorage(category);
    return [...(this.cache.get(this.getCacheKey(category)) || [])];
  }

  getAllActuals(category: Category): ActualTransaction[] {
    this.loadActualsFromStorage(category);
    return [...(this.actualsCache.get(this.getCacheKey(category)) || [])];
  }

  getById(category: Category, id: string): CategoryTransaction | undefined {
    this.loadFromStorage(category);
    return this.cache.get(this.getCacheKey(category))?.find(t => t.id === id);
  }

  add(category: Category, name: string, amounts: MonthlyAmounts): CategoryTransaction {
    this.loadFromStorage(category);
    const transaction: CategoryTransaction = {
      id: this.generateId(category),
      name,
      amounts: [...amounts] as MonthlyAmounts
    };
    const key = this.getCacheKey(category);
    const list = this.cache.get(key) || [];
    list.push(transaction);
    this.cache.set(key, list);
    this.saveToStorage(category);
    return transaction;
  }

  addActual(category: Category, actual: Omit<ActualTransaction, 'id'>): ActualTransaction {
    this.loadActualsFromStorage(category);
    const newActual: ActualTransaction = {
      ...actual,
      id: this.generateId(category) + '_act'
    };
    const key = this.getCacheKey(category);
    const list = this.actualsCache.get(key) || [];
    list.push(newActual);
    this.actualsCache.set(key, list);
    this.saveActualsToStorage(category);
    return newActual;
  }

  update(category: Category, id: string, updates: Partial<Omit<CategoryTransaction, 'id'>>): boolean {
    this.loadFromStorage(category);
    const key = this.getCacheKey(category);
    const transactions = this.cache.get(key) || [];
    const index = transactions.findIndex(t => t.id === id);

    if (index === -1) return false;

    const existing = transactions[index];
    transactions[index] = {
      ...existing,
      name: updates.name ?? existing.name,
      amounts: updates.amounts ? [...updates.amounts] as MonthlyAmounts : existing.amounts
    };

    this.saveToStorage(category);
    return true;
  }

  updateMonthAmount(category: Category, id: string, monthIndex: number, amount: number): boolean {
    this.loadFromStorage(category);
    const transaction = this.getById(category, id);
    if (!transaction) return false;
    
    transaction.amounts[monthIndex] = amount;
    this.saveToStorage(category);
    return true;
  }

  delete(category: Category, id: string): boolean {
    this.loadFromStorage(category);
    const key = this.getCacheKey(category);
    const transactions = this.cache.get(key) || [];
    const index = transactions.findIndex(t => t.id === id);

    if (index === -1) return false;

    transactions.splice(index, 1);
    this.saveToStorage(category);
    return true;
  }

  deleteActual(category: Category, id: string): boolean {
    this.loadActualsFromStorage(category);
     const key = this.getCacheKey(category);
    const actuals = this.actualsCache.get(key) || [];
    const index = actuals.findIndex(a => a.id === id);
    
    if (index === -1) return false;

    actuals.splice(index, 1);
    this.saveActualsToStorage(category);
    return true;
  }

  getTotalForMonth(category: Category, monthIndex: number): number {
    this.loadFromStorage(category);
    const transactions = this.cache.get(this.getCacheKey(category)) || [];
    return transactions.reduce((sum, t) => sum + (t.amounts[monthIndex] || 0), 0);
  }

  getActualTotalForMonth(category: Category, monthIndex: number): number {
    this.loadActualsFromStorage(category);
    const actuals = this.actualsCache.get(this.getCacheKey(category)) || [];
    return actuals
      .filter(a => a.monthIndex === monthIndex)
      .reduce((sum, a) => sum + a.amount, 0);
  }
  
  getRowTotal(category: Category, id: string): number {
    const transaction = this.getById(category, id);
    if (!transaction) return 0;
    return transaction.amounts.reduce((sum, amount) => sum + amount, 0);
  }

  copyFromPreviousYear(category: Category): void {
      const current = this.yearService.currentYear;
      const prev = current - 1;
      const prevKey = this.getStorageKey(category, prev);
      const stored = localStorage.getItem(prevKey);
      
      const currentCacheKey = this.getCacheKey(category);
      if (stored && (!this.cache.get(currentCacheKey) || this.cache.get(currentCacheKey)!.length === 0)) {
          const prevData = JSON.parse(stored) as CategoryTransaction[];
          const newData = prevData.map(t => ({
              ...t,
              id: this.generateId(category)
          }));
          this.cache.set(currentCacheKey, newData);
          this.saveToStorage(category);
          this.loaded.add(currentCacheKey);
      }
  }

  createEmptyAmounts(): MonthlyAmounts {
    return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }
  
  clear(category: Category): void {
     const key = this.getCacheKey(category);
     // Also clear storage?
     this.cache.set(key, []);
     this.actualsCache.set(key, []);
     localStorage.removeItem(this.getStorageKey(category, this.yearService.currentYear));
     localStorage.removeItem(this.getActualsStorageKey(category, this.yearService.currentYear));
     this.loaded.delete(key);
     this.actualsLoaded.delete(key);
  }
}
