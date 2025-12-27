import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class YearService {
  readonly availableYears = [2026, 2027, 2028, 2029, 2030];
  
  private _currentYear = new BehaviorSubject<number>(2026);
  currentYear$ = this._currentYear.asObservable();

  get currentYear(): number {
    return this._currentYear.value;
  }

  setYear(year: number): void {
    if (this.availableYears.includes(year)) {
      this._currentYear.next(year);
    }
  }
}
