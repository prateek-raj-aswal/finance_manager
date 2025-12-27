import { Component, Input, OnChanges, SimpleChanges, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-charts',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './charts.component.html',
  styleUrl: './charts.component.css'
})
export class ChartsComponent implements OnChanges {
  @Input() title = 'Monthly Trend';
  @Input() plannedData: number[] = []; // 12 values
  @Input() actualData: number[] = [];  // 12 values
  
  readonly months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  
  maxValue = 0;
  @Input() customMax?: number;

  ngOnChanges(): void {
    this.calculateMax();
  }

  calculateMax(): void {
    if (this.customMax) {
        this.maxValue = this.customMax;
        return;
    }
    const maxP = Math.max(...(this.plannedData || [0]));
    const maxA = Math.max(...(this.actualData || [0]));
    this.maxValue = Math.max(maxP, maxA) * 1.1; // Add 10% buffering
    if (this.maxValue === 0) this.maxValue = 100;
  }

  getHeight(value: number): number {
    return (value / this.maxValue) * 100;
  }
}
