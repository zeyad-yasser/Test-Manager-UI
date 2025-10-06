// src/app/components/test-results/test-results.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface TestExecutionResult {
  scenarioId: number;
  status: 'running' | 'passed' | 'failed' | 'error';
  actualResponse: string;
  requestId: string;
  executionTime: number;
  error?: string;
}

interface TestRunSummary {
  totalTests: number;
  passed: number;
  failed: number;
  errors: number;
  executionTime: number;
  results: TestExecutionResult[];
}

@Component({
  selector: 'app-test-results',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './test-results.component.html',
  styleUrls: ['./test-results.component.css']
})
export class TestResultsComponent implements OnInit {
  summary: TestRunSummary | null = null;
  filteredResults: TestExecutionResult[] = [];
  filterStatus: 'all' | 'passed' | 'failed' | 'error' = 'all';
  searchTerm: string = '';
  currentDate = new Date();

  constructor(private router: Router) {
    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state) {
      this.summary = navigation.extras.state['summary'];
    }
  }

  ngOnInit(): void {
    if (!this.summary) {
      // Create mock summary for demonstration
      this.summary = {
        totalTests: 5,
        passed: 3,
        failed: 2,
        errors: 0,
        executionTime: 8500,
        results: [
          {
            scenarioId: 1,
            status: 'passed',
            actualResponse: '00000 - SUCCESS',
            requestId: 'req-1-123456',
            executionTime: 1500
          },
          {
            scenarioId: 2,
            status: 'failed',
            actualResponse: '12001 - Insufficient balance',
            requestId: 'req-2-123457',
            executionTime: 2000,
            error: 'Balance check failed'
          },
          {
            scenarioId: 3,
            status: 'passed',
            actualResponse: '00000 - SUCCESS',
            requestId: 'req-3-123458',
            executionTime: 1800
          }
        ]
      };
    }
    this.applyFilters();
  }

  applyFilters(): void {
    if (!this.summary) return;

    let results = [...this.summary.results];

    // Filter by status
    if (this.filterStatus !== 'all') {
      results = results.filter(r => r.status === this.filterStatus);
    }

    // Filter by search term
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      results = results.filter(r => 
        r.actualResponse.toLowerCase().includes(term) ||
        r.requestId.toLowerCase().includes(term) ||
        r.scenarioId.toString().includes(term)
      );
    }

    this.filteredResults = results;
  }

  onFilterChange(status: 'all' | 'passed' | 'failed' | 'error'): void {
    this.filterStatus = status;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  getSuccessRate(): number {
    if (!this.summary || this.summary.totalTests === 0) return 0;
    return Math.round((this.summary.passed / this.summary.totalTests) * 100);
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'passed': return '✓';
      case 'failed': return '✗';
      case 'error': return '⚠';
      case 'running': return '⏳';
      default: return '•';
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'passed': return 'status-passed';
      case 'failed': return 'status-failed';
      case 'error': return 'status-error';
      case 'running': return 'status-running';
      default: return 'status-default';
    }
  }

  exportToCSV(): void {
    if (!this.summary) return;

    const headers = ['Scenario ID', 'Status', 'Actual Response', 'Request ID', 'Execution Time (ms)', 'Error'];
    const rows = this.summary.results.map(r => [
      r.scenarioId,
      r.status,
      `"${r.actualResponse.replace(/"/g, '""')}"`,
      r.requestId,
      r.executionTime,
      r.error ? `"${r.error.replace(/"/g, '""')}"` : ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-results-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  goBack(): void {
    this.router.navigate(['/runner']);
  }

  runAgain(): void {
    this.router.navigate(['/runner']);
  }

  clearFilters(): void {
    this.filterStatus = 'all';
    this.searchTerm = '';
    this.applyFilters();
  }
}