import { Injectable, inject } from '@angular/core';
import { Goal } from '../models/finance.model';
import { YearService } from './year.service';

@Injectable({
  providedIn: 'root'
})
export class GoalService {
  private yearService = inject(YearService);
  
  private goals: Goal[] = [];
  private loadedYear: number | null = null;
  private readonly LEGACY_KEY = 'finance_goals';

  private getKey(year: number): string {
      return `finance_goals_${year}`;
  }

  private load(): void {
    const year = this.yearService.currentYear;
    if (this.loadedYear === year) return;

    this.goals = [];
    try {
      const key = this.getKey(year);
      const stored = localStorage.getItem(key);
      if (stored) {
        this.goals = JSON.parse(stored) as Goal[];
      } else {
        // Fallback / Migration
        if (year === 2026) {
           const legacy = localStorage.getItem(this.LEGACY_KEY);
           if (legacy) {
               this.goals = JSON.parse(legacy);
               this.save(); // Migrate
           }
        } else {
            // Future: Clone from previous year
            const prev = localStorage.getItem(this.getKey(year - 1));
            if (prev) {
                const prevGoals = JSON.parse(prev) as Goal[];
                // Deep copy to ensure references are broken
                this.goals = prevGoals.map(g => ({ ...g }));
                this.save();
            }
        }
      }
      this.loadedYear = year;
    } catch (err) {
      console.error('Error loading goals', err);
    }
  }

  private save(): void {
    const year = this.yearService.currentYear;
    localStorage.setItem(this.getKey(year), JSON.stringify(this.goals));
  }

  getAll(): Goal[] {
    this.load();
    return [...this.goals];
  }

  getById(id: string): Goal | undefined {
    this.load();
    return this.goals.find(g => g.id === id);
  }

  add(goal: Omit<Goal, 'id'>): Goal {
    this.load();
    const newGoal: Goal = {
      ...goal,
      id: `goal_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    };
    this.goals.push(newGoal);
    this.save();
    return newGoal;
  }

  update(id: string, updates: Partial<Omit<Goal, 'id'>>): boolean {
    this.load();
    const index = this.goals.findIndex(g => g.id === id);
    if (index === -1) return false;

    this.goals[index] = { ...this.goals[index], ...updates };
    this.save();
    return true;
  }

  delete(id: string): boolean {
    this.load();
    const index = this.goals.findIndex(g => g.id === id);
    if (index === -1) return false;

    this.goals.splice(index, 1);
    this.save();
    return true;
  }

  seedGoals(data: any): void {
    if (this.yearService.currentYear !== 2026) return;

    // Check if 2026 exists
    const key = this.getKey(2026);
    if (localStorage.getItem(key)) return;
    
    // Check legacy (load() handles this internally but seed is explicit)
    // Actually, simply calling load() might migrate legacy.
    // But if we want to seed from JSON because NO data exists:
    if (localStorage.getItem(this.LEGACY_KEY)) {
        this.load();
        return;
    }

    const goalsList = data.goals || [];
    this.goals = goalsList.map((g: any) => ({
      id: this.generateGoalId(g.name),
      name: g.name,
      linkedFunds: g.linkedFunds || [],
      monthlySIP: g.monthlySIP || 0,
      targetAmount: g.targetAmount || 0,
      currentValue: g.currentValue || 0,
      liquid: g.liquid || false,
      targetDate: g.targetDate || '',
      startDate: g.startDate || ''
    }));
    this.loadedYear = 2026;
    this.save();
  }

  private generateGoalId(name: string): string {
    return 'goal_' + name.replace(/\s+/g, '_').toLowerCase();
  }
}
