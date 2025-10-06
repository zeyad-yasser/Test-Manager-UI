// src/app/components/test-runner/test-runner.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

interface TestScenario {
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
  selector: 'app-test-runner',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './test-runner.component.html',
  styleUrls: ['./test-runner.component.css']
})
export class TestRunnerComponent {
  scenarios: TestScenario[] = [
    {
      id: 1,
      paymentSystem: 'CORE',
      api: 'Account History',
      scenarioDescription: 'BALINQ request using Active Retail Account with Balance and no fees',
      expectedResponse: '12015 - Invalid technical data',
      status: '',
      actualResponse: '',
      requestId: '',
      sampleRequest: ''
    },
    {
      id: 2,
      paymentSystem: 'CORE',
      api: 'Account History',
      scenarioDescription: 'BALINQ request using Active Retail Account with Balance and Zero fees',
      expectedResponse: '00000 - SUCCESS',
      status: '',
      actualResponse: '',
      requestId: '',
      sampleRequest: ''
    }
  ];

  selectedScenarios: Set<number> = new Set();
  isRunning = false;
  currentTestIndex = 0;
  testResults: TestExecutionResult[] = [];
  summary: TestRunSummary | null = null;

  constructor(private router: Router) {}

  toggleScenario(id: number): void {
    if (this.selectedScenarios.has(id)) {
      this.selectedScenarios.delete(id);
    } else {
      this.selectedScenarios.add(id);
    }
  }

  selectAll(): void {
    this.scenarios.forEach(s => this.selectedScenarios.add(s.id));
  }

  deselectAll(): void {
    this.selectedScenarios.clear();
  }

  getSelectedScenarios(): TestScenario[] {
    return this.scenarios.filter(s => this.selectedScenarios.has(s.id));
  }

  runSelectedTests(): void {
    const selected = this.getSelectedScenarios();
    if (selected.length === 0) {
      alert('Please select at least one test scenario to run');
      return;
    }

    this.isRunning = true;
    this.currentTestIndex = 0;
    this.testResults = [];
    this.summary = null;

    // Simulate test execution (replace with actual API call)
    this.simulateTestExecution(selected);
  }

  private simulateTestExecution(scenarios: TestScenario[]): void {
    const results: TestExecutionResult[] = [];
    let totalTime = 0;

    scenarios.forEach((scenario, index) => {
      setTimeout(() => {
        this.currentTestIndex = index;
        const executionTime = Math.floor(Math.random() * 2000) + 500;
        const success = Math.random() > 0.3;
        
        const result: TestExecutionResult = {
          scenarioId: scenario.id,
          status: success ? 'passed' : 'failed',
          actualResponse: success ? scenario.expectedResponse : '12001 - Error occurred',
          requestId: `req-${scenario.id}-${Date.now()}`,
          executionTime: executionTime,
          error: success ? undefined : 'Simulated error'
        };
        
        results.push(result);
        totalTime += executionTime;

        if (index === scenarios.length - 1) {
          // All tests completed
          setTimeout(() => {
            this.testResults = results;
            this.summary = {
              totalTests: scenarios.length,
              passed: results.filter(r => r.status === 'passed').length,
              failed: results.filter(r => r.status === 'failed').length,
              errors: results.filter(r => r.status === 'error').length,
              executionTime: totalTime,
              results: results
            };
            this.isRunning = false;
          }, 500);
        }
      }, index * 1500);
    });
  }

  runSingleTest(scenario: TestScenario): void {
    this.isRunning = true;
    
    // Simulate single test execution
    setTimeout(() => {
      const executionTime = Math.floor(Math.random() * 2000) + 500;
      const success = Math.random() > 0.3;
      
      const result: TestExecutionResult = {
        scenarioId: scenario.id,
        status: success ? 'passed' : 'failed',
        actualResponse: success ? scenario.expectedResponse : '12001 - Error occurred',
        requestId: `req-${scenario.id}-${Date.now()}`,
        executionTime: executionTime,
        error: success ? undefined : 'Simulated error'
      };
      
      this.testResults = [result];
      this.isRunning = false;
      alert(`Test ${success ? 'PASSED' : 'FAILED'}: ${result.actualResponse}`);
    }, 1500);
  }

  exportResults(): void {
    if (!this.summary) return;

    const reportContent = `# Test Execution Report
Generated: ${new Date().toLocaleString()}

## Summary
- Total Tests: ${this.summary.totalTests}
- Passed: ${this.summary.passed}
- Failed: ${this.summary.failed}
- Errors: ${this.summary.errors}
- Execution Time: ${this.summary.executionTime}ms

## Details
${this.summary.results.map((result, index) => `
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

  viewResults(): void {
    this.router.navigate(['/results'], { state: { summary: this.summary } });
  }

  getProgressPercentage(): number {
    if (!this.selectedScenarios.size) return 0;
    return Math.round((this.currentTestIndex / this.selectedScenarios.size) * 100);
  }
}