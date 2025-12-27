import { Component, inject, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { GoalService } from '../../core/services/goal.service';
import { Category, CategoryTransaction, ActualTransaction, Goal } from '../../core/models/finance.model';
import { YearService } from '../../core/services/year.service';

@Component({
  selector: 'app-planned-transactions-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planned-transactions-table.component.html',
  styleUrl: './planned-transactions-table.component.css'
})
export class PlannedTransactionsTableComponent implements OnInit, OnChanges {
  private readonly transactionService = inject(CategoryTransactionService);
  private readonly goalService = inject(GoalService);
  private readonly yearService = inject(YearService);

  @Input() category!: Category;
  @Input() title = 'Planned Transactions';
  @Output() transactionsChanged = new EventEmitter<void>();

  transactions: CategoryTransaction[] = [];
  goals: Goal[] = [];
  
  // Track actuals: ParentID -> MonthIndex -> ActualTransaction[]
  actualsMap: Map<string, ActualTransaction[]> = new Map();

  readonly months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  // Add Form State
  showAddForm = false;
  newTransactionName = '';
  newTransactionUniformAmount = 0;

  // Edit State
  editingId: string | null = null;
  
  // Actual Modal State
  showActualModal = false;
  selectedTransaction: CategoryTransaction | null = null;
  selectedMonthIndex: number = -1;
  
  // Actual Form Data
  actualAmount: number = 0;
  actualDate: string = '';
  selectedGoalId: string = '';
  
  ngOnInit(): void {
    this.yearService.currentYear$.subscribe(() => {
        this.loadTransactions();
        this.loadgoals();
        this.transactionsChanged.emit();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['category'] && !changes['category'].firstChange) {
      this.loadTransactions();
    }
  }

  loadTransactions(): void {
    if (!this.category) return;
    this.transactions = this.transactionService.getAll(this.category);
    this.refreshActualsMap();
  }

  loadgoals(): void {
    this.goals = this.goalService.getAll();
  }

  refreshActualsMap(): void {
    const allActuals = this.transactionService.getAllActuals(this.category);
    this.actualsMap.clear();
    
    allActuals.forEach(a => {
      const key = `${a.parentId}-${a.monthIndex}`;
      if (!this.actualsMap.has(key)) {
        this.actualsMap.set(key, []);
      }
      this.actualsMap.get(key)?.push(a);
    });
  }

  getActuals(t: CategoryTransaction, monthIndex: number): ActualTransaction[] {
    return this.actualsMap.get(`${t.id}-${monthIndex}`) ?? [];
  }

  hasActual(t: CategoryTransaction, monthIndex: number): boolean {
    return (this.getActuals(t, monthIndex).length ?? 0) > 0;
  }

  onActualCheck(t: CategoryTransaction, monthIndex: number, event: Event): void {
    // Simply open the modal to manage actuals
    this.openActualModal(t, monthIndex);
  }

  openActualModal(t: CategoryTransaction, monthIndex: number): void {
    this.selectedTransaction = t;
    this.selectedMonthIndex = monthIndex;
    this.showActualModal = true;
    
    // Default values
    this.actualAmount = t.amounts[monthIndex];
    this.actualDate = new Date().toISOString().split('T')[0];
    this.selectedGoalId = '';
  }

  closeActualModal(): void {
    this.showActualModal = false;
    this.selectedTransaction = null;
    this.selectedMonthIndex = -1;
  }

  saveActual(): void {
    if (!this.selectedTransaction || this.selectedMonthIndex === -1) return;

    this.transactionService.addActual(this.category, {
      parentId: this.selectedTransaction.id,
      category: this.category,
      monthIndex: this.selectedMonthIndex as any,
      date: this.actualDate,
      amount: this.actualAmount,
      linkedGoalId: (this.canLinkToGoal() && this.selectedGoalId) ? this.selectedGoalId : undefined
    });

    this.refreshActualsMap();
    this.transactionsChanged.emit();
    this.closeActualModal();
  }

  deleteActualEntry(actualId: string): void {
    if (confirm('Delete this actual transaction record?')) {
      this.transactionService.deleteActual(this.category, actualId);
      this.refreshActualsMap();
      this.transactionsChanged.emit();
      // If modal is open, it stays open to see updated list, or we could close it?
      // Since we refresh map, list in modal (if we showed it) would update.
      // But currently modal is just "Add". We should probably list existing ones in modal?
    }
  }

  canLinkToGoal(): boolean {
    return this.category === 'INVESTMENTS' || this.category === 'EMERGENCY';
  }

  // ... existing methods ...

  /**
   * Gets the amount for a specific transaction and month.
   */
  getAmount(transaction: CategoryTransaction, monthIndex: number): number {
    return transaction.amounts[monthIndex];
  }

  /**
   * Gets the row total for a transaction.
   */
  getRowTotal(transaction: CategoryTransaction): number {
    return transaction.amounts.reduce((sum, amt) => sum + amt, 0);
  }

  /**
   * Gets the column total for a month (sum of all transactions).
   */
  getMonthTotal(monthIndex: number): number {
    return this.transactionService.getTotalForMonth(this.category, monthIndex);
  }

  // Month Selection State
  selectedMonthsState: boolean[] = Array(12).fill(true);

  openAddForm(): void {
    this.showAddForm = true;
    this.newTransactionName = '';
    this.newTransactionUniformAmount = 0;
    this.selectAllMonths();
  }

  cancelAdd(): void {
    this.showAddForm = false;
    this.newTransactionName = '';
    this.newTransactionUniformAmount = 0;
  }

  toggleMonthSelection(index: number): void {
    this.selectedMonthsState[index] = !this.selectedMonthsState[index];
  }

  selectAllMonths(): void {
    this.selectedMonthsState.fill(true);
  }

  selectNoMonths(): void {
    this.selectedMonthsState.fill(false);
  }

  addTransaction(): void {
    if (!this.newTransactionName.trim()) return;

    const amounts = this.transactionService.createEmptyAmounts();
    for(let i=0; i<12; i++) {
        if(this.selectedMonthsState[i]) {
            amounts[i] = this.newTransactionUniformAmount;
        }
    }
    
    this.transactionService.add(this.category, this.newTransactionName.trim(), amounts);

    this.loadTransactions();
    this.cancelAdd();
    this.transactionsChanged.emit();
  }

  /**
   * Starts editing a transaction name.
   */
  startEditing(id: string): void {
    this.editingId = id;
  }

  /**
   * Stops editing.
   */
  stopEditing(): void {
    this.editingId = null;
  }

  /**
   * Checks if a transaction is currently being edited.
   */
  isEditing(id: string): boolean {
    return this.editingId === id;
  }

  /**
   * Updates a transaction's name.
   */
  updateName(id: string, name: string): void {
    this.transactionService.update(this.category, id, { name });
    this.loadTransactions();
    this.transactionsChanged.emit();
  }

  /**
   * Updates a specific month's amount for a transaction.
   */
  updateAmount(id: string, monthIndex: number, value: number): void {
    this.transactionService.updateMonthAmount(this.category, id, monthIndex, value);
    this.loadTransactions();
    this.transactionsChanged.emit();
  }

  /**
   * Deletes a transaction after confirmation.
   */
  deleteTransaction(id: string, name: string): void {
    if (confirm(`Delete "${name}"? This cannot be undone.`)) {
      this.transactionService.delete(this.category, id);
      this.loadTransactions();
      this.transactionsChanged.emit();
    }
  }

  /**
   * Handles blur event on amount input.
   */
  onAmountBlur(event: Event, id: string, monthIndex: number): void {
    const input = event.target as HTMLInputElement;
    const value = parseFloat(input.value) || 0;
    this.updateAmount(id, monthIndex, value);
  }

  /**
   * Handles Enter key on amount input.
   */
  onAmountKeydown(event: KeyboardEvent, id: string, monthIndex: number): void {
    if (event.key === 'Enter') {
      const input = event.target as HTMLInputElement;
      const value = parseFloat(input.value) || 0;
      this.updateAmount(id, monthIndex, value);
      input.blur();
    }
  }

  /**
   * Handles blur event on name input.
   */
  onNameBlur(event: Event, id: string): void {
    const input = event.target as HTMLInputElement;
    this.updateName(id, input.value);
    this.stopEditing();
  }

  /**
   * Handles Enter key on name input.
   */
  onNameEnter(event: Event, id: string): void {
    const input = event.target as HTMLInputElement;
    this.updateName(id, input.value);
    this.stopEditing();
    input.blur();
  }
}
