import { Routes } from '@angular/router';
import { LayoutComponent } from './layout/layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/finance-dashboard/finance-dashboard.component')
          .then(m => m.FinanceDashboardComponent)
      },
      {
        path: 'liabilities',
        loadComponent: () => import('./pages/liabilities-page/liabilities-page')
          .then(m => m.LiabilitiesPage)
      },
      {
        path: 'needs',
        loadComponent: () => import('./pages/needs/needs-page.component')
          .then(m => m.NeedsPageComponent)
      },
      {
        path: 'wants',
        loadComponent: () => import('./pages/wants/wants-page.component')
          .then(m => m.WantsPageComponent)
      },
      {
        path: 'investments',
        loadComponent: () => import('./pages/investments/investments-page.component')
          .then(m => m.InvestmentsPageComponent)
      },
      {
        path: 'savings',
        loadComponent: () => import('./pages/savings/savings-page.component')
          .then(m => m.SavingsPageComponent)
      },
      {
        path: 'goals',
        loadComponent: () => import('./pages/goals/goals-page.component')
          .then(m => m.GoalsPageComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
