import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { YearService } from '../core/services/year.service';

/**
 * Main layout component with left navigation sidebar.
 * Contains the router-outlet for page content.
 */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent {
  private yearService = inject(YearService);
  
  years = this.yearService.availableYears;
  currentYear$ = this.yearService.currentYear$;

  /** Navigation items */
  readonly navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/liabilities', label: 'Liabilities', icon: '🏦' },
    { path: '/needs', label: 'Needs', icon: '🏠' },
    { path: '/wants', label: 'Wants', icon: '🛍️' },
    { path: '/investments', label: 'Investments', icon: '📈' },
    { path: '/savings', label: 'Savings', icon: '💰' },
    { path: '/goals', label: 'Goals', icon: '🎯' }
  ];

  setYear(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.yearService.setYear(+value);
    // Reload page to ensure all components refresh?
    // Ideally components should react to YearService.
    // Given the amount of components, a hard reload or simple window.location.reload() might be lazy but safe.
    // But "Preserve backward compatibility" implies SPA.
    // I will use window.location.reload() for safety in this refactor step IF components don't react.
    // But let's try to make it reactive first.
    // Actually, `CategoryTransactionService` relies on `loadFromStorage` which uses `currentYear`.
    // But `Component.ngOnInit` calls `getAll`.
    // If I don't reload, the components won't call `getAll` again.
    // So yes, window.location.reload() or router stored navigation is easiest.
    window.location.reload(); 
  }
}
