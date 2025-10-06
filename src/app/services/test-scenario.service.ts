// test-scenario.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map, tap } from 'rxjs/operators';

export interface TestScenario {
  id: number;
  paymentSystem: string;
  api: string;
  scenarioDescription: string;
  expectedResponse: string;
  status: string;
  actualResponse: string;
  requestId: string;
  sampleRequest: string;
}

export interface TestExecutionResult {
  scenarioId: number;
  status: 'running' | 'passed' | 'failed' | 'error';
  actualResponse: string;
  requestId: string;
  executionTime: number;
  error?: string;
}

export interface TestRunSummary {
  totalTests: number;
  passed: number;
  failed: number;
  errors: number;
  executionTime: number;
  results: TestExecutionResult[];
}

@Injectable({
  providedIn: 'root'
})
export class TestScenarioService {
  private apiUrl = '/api/test-scenarios';
  private scenariosSubject = new BehaviorSubject<TestScenario[]>([]);
  public scenarios$ = this.scenariosSubject.asObservable();

  private testRunningSubject = new BehaviorSubject<boolean>(false);
  public testRunning$ = this.testRunningSubject.asObservable();

  constructor(private http: HttpClient) {}

  // Get all scenarios
  getScenarios(): Observable<TestScenario[]> {
    return this.http.get<TestScenario[]>(this.apiUrl).pipe(
      tap(scenarios => this.scenariosSubject.next(scenarios))
    );
  }

  // Get single scenario
  getScenario(id: number): Observable<TestScenario> {
    return this.http.get<TestScenario>(`${this.apiUrl}/${id}`);
  }

  // Create new scenario
  createScenario(scenario: Omit<TestScenario, 'id'>): Observable<TestScenario> {
    return this.http.post<TestScenario>(this.apiUrl, scenario).pipe(
      tap(newScenario => {
        const current = this.scenariosSubject.value;
        this.scenariosSubject.next([...current, newScenario]);
      })
    );
  }

  // Update scenario
  updateScenario(id: number, scenario: Partial<TestScenario>): Observable<TestScenario> {
    return this.http.put<TestScenario>(`${this.apiUrl}/${id}`, scenario).pipe(
      tap(updated => {
        const current = this.scenariosSubject.value;
        const index = current.findIndex(s => s.id === id);
        if (index !== -1) {
          current[index] = updated;
          this.scenariosSubject.next([...current]);
        }
      })
    );
  }

  // Delete scenario
  deleteScenario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const current = this.scenariosSubject.value;
        this.scenariosSubject.next(current.filter(s => s.id !== id));
      })
    );
  }

  // Run all tests
  runTests(scenarios: TestScenario[]): Observable<TestRunSummary> {
    this.testRunningSubject.next(true);
    return this.http.post<TestRunSummary>(`${this.apiUrl}/run`, { scenarios }).pipe(
      tap(() => this.testRunningSubject.next(false))
    );
  }

  // Run single test
  runSingleTest(scenario: TestScenario): Observable<TestExecutionResult> {
    return this.http.post<TestExecutionResult>(`${this.apiUrl}/run-single`, { scenario });
  }

  // Export scenarios to JSON
  exportScenarios(scenarios: TestScenario[]): void {
    const dataStr = JSON.stringify(scenarios, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-scenarios-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Import scenarios from JSON
  importScenarios(file: File): Observable<TestScenario[]> {
    return new Observable(observer => {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const scenarios = JSON.parse(e.target.result);
          observer.next(scenarios);
          observer.complete();
        } catch (error) {
          observer.error(error);
        }
      };
      reader.onerror = error => observer.error(error);
      reader.readAsText(file);
    });
  }

  // Export to CSV
  exportToCSV(scenarios: TestScenario[]): void {
    const headers = [
      'ID',
      'Payment System',
      'API',
      'Scenario Description',
      'Expected Response',
      'Actual Response',
      'Status',
      'Request ID'
    ];

    const csvContent = [
      headers.join(','),
      ...scenarios.map(s => [
        s.id,
        `"${s.paymentSystem}"`,
        `"${s.api}"`,
        `"${s.scenarioDescription.replace(/"/g, '""')}"`,
        `"${s.expectedResponse}"`,
        `"${s.actualResponse}"`,
        `"${s.status}"`,
        `"${s.requestId}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-scenarios-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  // Generate test report
  generateReport(summary: TestRunSummary): void {
    const reportContent = `
# Test Execution Report
Generated: ${new Date().toLocaleString()}

## Summary
- Total Tests: ${summary.totalTests}
- Passed: ${summary.passed}
- Failed: ${summary.failed}
- Errors: ${summary.errors}
- Execution Time: ${summary.executionTime}ms

## Details
${summary.results.map((result, index) => `
### Test ${index + 1} - Scenario ID: ${result.scenarioId}
- Status: ${result.status.toUpperCase()}
- Actual Response: ${result.actualResponse}
- Request ID: ${result.requestId}
- Execution Time: ${result.executionTime}ms
${result.error ? `- Error: ${result.error}` : ''}
`).join('\n')}
    `.trim();

    const blob = new Blob([reportContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-report-${new Date().toISOString().split('T')[0]}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }
}