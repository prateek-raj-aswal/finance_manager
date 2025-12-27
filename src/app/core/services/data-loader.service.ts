import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map } from 'rxjs';
import { Category } from '../models/finance.model';

export interface BudgetConfig {
  year: number;
  monthlyIncome: number;
  budgetPercent: Record<Category, number>;
}

export interface PlannedData {
  category: string;
  transactions?: any[];
  funds?: any[];
  items?: any[];
  monthlyTotal?: number;
}

export interface GoalsData {
  goals: any[];
}

@Injectable({
  providedIn: 'root'
})
export class DataLoaderService {
  private http = inject(HttpClient);

  loadBudgetConfig(): Observable<BudgetConfig> {
    return this.http.get<BudgetConfig>('assets/data/budget-config.json');
  }

  loadPlannedData(): Observable<Record<Category, PlannedData>> {
    return forkJoin({
      NEEDS: this.http.get<PlannedData>('assets/data/needs-planned.json'),
      WANTS: this.http.get<PlannedData>('assets/data/wants-planned.json'),
      INVESTMENTS: this.http.get<PlannedData>('assets/data/investments-planned.json'),
      EMERGENCY: this.http.get<PlannedData>('assets/data/savings-planned.json')
    }).pipe(
      map(results => ({
        NEEDS: results.NEEDS,
        WANTS: results.WANTS,
        INVESTMENTS: results.INVESTMENTS,
        EMERGENCY: results.EMERGENCY
      }))
    );
  }

  loadGoals(): Observable<GoalsData> {
    return this.http.get<GoalsData>('assets/data/goals.json');
  }

  loadLiabilities(): Observable<any> {
    return this.http.get('assets/data/liabilities.json');
  }
}
