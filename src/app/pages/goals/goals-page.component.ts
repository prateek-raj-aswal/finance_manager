import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GoalService } from '../../core/services/goal.service';
import { CategoryTransactionService } from '../../core/services/category-transaction.service';
import { Goal, Category, ActualTransaction } from '../../core/models/finance.model';
import { YearService } from '../../core/services/year.service';

@Component({
  selector: 'app-goals-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './goals-page.component.html',
  styleUrl: './goals-page.component.css'
})
export class GoalsPageComponent implements OnInit {
  private goalService = inject(GoalService);
  private transactionService = inject(CategoryTransactionService);
  private yearService = inject(YearService);

  goals: Goal[] = [];
  
  // Progress map: GoalId -> Accumulated Amount
  progressMap: Record<string, number> = {};

  ngOnInit(): void {
    this.yearService.currentYear$.subscribe(() => {
        this.loadGoals();
    });
  }

  loadGoals(): void {
    this.goals = this.goalService.getAll();
    this.calculateProgress();
  }

  calculateProgress(): void {
    const investmentActuals = this.transactionService.getAllActuals('INVESTMENTS');
    const savingsActuals = this.transactionService.getAllActuals('EMERGENCY');
    const allActuals = [...investmentActuals, ...savingsActuals];

    this.progressMap = {};
    
    this.goals.forEach(goal => {
      const total = allActuals
        .filter(a => {
          if (a.linkedGoalId === goal.id) return true;
          if (goal.linkedFunds && goal.linkedFunds.length > 0) {
             const parent = this.transactionService.getById(a.category, a.parentId);
             if (parent && goal.linkedFunds.includes(parent.name)) return true;
          }
          return false;
        })
        .reduce((sum, a) => sum + a.amount, 0);
      this.progressMap[goal.id] = total + (goal.currentValue || 0);
    });
  }

  getMetaColor(goal: Goal): string {
    return 'var(--accent-blue)'; 
  }

  getDurationText(goal: Goal): string {
    if (!goal.targetDate) return '';
    const target = new Date(goal.targetDate);
    const now = new Date();
    
    // Calculate months difference
    let months = (target.getFullYear() - now.getFullYear()) * 12;
    months -= now.getMonth();
    months += target.getMonth();
    
    if (months <= 0) return 'Due / Overdue';
    
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    
    if (years > 0) {
        return `${years}y ${remainingMonths}m remaining`;
    }
    return `${months}m remaining`;
  }

  getPercent(goal: Goal): number {
    const current = this.progressMap[goal.id] || 0;
    if (goal.targetAmount <= 0) return 0;
    return Math.min(100, (current / goal.targetAmount) * 100);
  }

  // Modal State
  showModal = false;
  isEditing = false;
  editingId: string | null = null;

  // Form Fields
  goalName = '';
  goalTargetAmount = 0;
  goalTargetDate = '';
  goalStartDate = '';
  goalCurrentValue = 0; // Initial Saved Amount
  goalMonthlySIP = 0;

  openAddForm(): void {
    this.isEditing = false;
    this.editingId = null;
    this.resetForm();
    this.showModal = true;
  }

  openEditForm(goal: Goal): void {
    this.isEditing = true;
    this.editingId = goal.id;
    
    this.goalName = goal.name;
    this.goalTargetAmount = goal.targetAmount;
    this.goalTargetDate = goal.targetDate || '';
    this.goalStartDate = goal.startDate || '';
    this.goalCurrentValue = goal.currentValue;
    this.goalMonthlySIP = goal.monthlySIP;

    this.showModal = true;
  }

  resetForm(): void {
    this.goalName = '';
    this.goalTargetAmount = 0;
    this.goalTargetDate = '';
    this.goalStartDate = '';
    this.goalCurrentValue = 0;
    this.goalMonthlySIP = 0;
  }

  cancelModal(): void {
    this.showModal = false;
    this.resetForm();
  }

  saveGoal(): void {
    if (!this.goalName || this.goalTargetAmount <= 0) return;
    
    const goalData = {
      name: this.goalName,
      targetAmount: this.goalTargetAmount,
      targetDate: this.goalTargetDate,
      startDate: this.goalStartDate,
      currentValue: this.goalCurrentValue,
      monthlySIP: this.goalMonthlySIP,
      // Preserve existing if editing, else empty
      linkedFunds: this.isEditing && this.editingId ? this.goalService.getById(this.editingId)?.linkedFunds || [] : [], 
      liquid: false
    };

    if (this.isEditing && this.editingId) {
      this.goalService.update(this.editingId, goalData);
    } else {
      this.goalService.add(goalData);
    }
    
    this.showModal = false;
    this.loadGoals();
  }

  deleteGoal(id: string): void {
    if(confirm('Delete this goal? Linked transactions will remain but become unlinked.')) {
      this.goalService.delete(id);
      this.loadGoals();
    }
  }
}
