import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { APP_INITIALIZER } from '@angular/core'; // Added APP_INITIALIZER
import { forkJoin, tap, catchError, of } from 'rxjs';

import { App } from './app/app.component';
import { routes } from './app/app.routes';

import { DataLoaderService } from './app/core/services/data-loader.service';
import { CategoryTransactionService } from './app/core/services/category-transaction.service';
import { GoalService } from './app/core/services/goal.service';
import { BudgetConfigService } from './app/core/services/budget-config.service';

import { LiabilityService } from './app/core/services/liability.service';

function initApp(
  dataLoader: DataLoaderService, 
  txnService: CategoryTransactionService,
  goalService: GoalService,
  budgetService: BudgetConfigService,
  liabilityService: LiabilityService
) {
  return () => forkJoin([
    dataLoader.loadBudgetConfig().pipe(tap(data => budgetService.seedConfig(data))),
    dataLoader.loadPlannedData().pipe(tap(data => txnService.seedData(data))),
    dataLoader.loadGoals().pipe(tap(data => goalService.seedGoals(data))),
    dataLoader.loadLiabilities().pipe(tap(data => liabilityService.seed(data)))
  ]).pipe(
    catchError(err => {
      console.error('Failed to load seed data', err);
      // Return null or empty array to allow app to continue
      return of(null);
    })
  );
}

bootstrapApplication(App, {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    {
      provide: APP_INITIALIZER,
      useFactory: initApp,
      deps: [DataLoaderService, CategoryTransactionService, GoalService, BudgetConfigService, LiabilityService],
      multi: true
    }
  ]
}).catch(err => console.error(err));

