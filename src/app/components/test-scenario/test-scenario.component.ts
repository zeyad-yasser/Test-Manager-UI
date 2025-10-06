// src/app/components/test-scenario/test-scenario.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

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

@Component({
  selector: 'app-test-scenario',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './test-scenario.component.html',
  styleUrls: ['./test-scenario.component.css']
})
export class TestScenarioComponent {
  scenarios: TestScenario[] = [
    {
      id: 1,
      paymentSystem: 'CORE',
      api: 'Account History',
      scenarioDescription: 'BALINQ request using Active Retail Account with Balance and no fees parameters',
      expectedResponse: '12015 - Invalid technical data',
      status: '',
      actualResponse: '12015 - Invalid technical data',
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
      actualResponse: '00000 - SUCCESS',
      requestId: '',
      sampleRequest: ''
    }
  ];

  currentScenario: TestScenario = this.getEmptyScenario();
  editingId: number | null = null;
  errors: { [key: string]: string } = {};

  constructor(private router: Router) {}

  private getEmptyScenario(): TestScenario {
    return {
      id: 0,
      paymentSystem: '',
      api: '',
      scenarioDescription: '',
      expectedResponse: '',
      status: '',
      actualResponse: '',
      requestId: '',
      sampleRequest: ''
    };
  }

  validateForm(): boolean {
    this.errors = {};
    
    if (!this.currentScenario.paymentSystem.trim()) {
      this.errors['paymentSystem'] = 'Payment System is required';
    }
    if (!this.currentScenario.api.trim()) {
      this.errors['api'] = 'API is required';
    }
    if (!this.currentScenario.scenarioDescription.trim()) {
      this.errors['scenarioDescription'] = 'Scenario Description is required';
    }
    if (!this.currentScenario.expectedResponse.trim()) {
      this.errors['expectedResponse'] = 'Expected Response is required';
    }
    
    return Object.keys(this.errors).length === 0;
  }

  onInputChange(field: string, value: string): void {
    this.currentScenario = { ...this.currentScenario, [field]: value };
    if (this.errors[field]) {
      delete this.errors[field];
    }
  }

  handleSubmit(): void {
    if (!this.validateForm()) return;

    if (this.editingId) {
      this.scenarios = this.scenarios.map(s => 
        s.id === this.editingId ? { ...this.currentScenario, id: this.editingId } : s
      );
      this.editingId = null;
    } else {
      const newScenario = {
        ...this.currentScenario,
        id: Date.now()
      };
      this.scenarios = [...this.scenarios, newScenario];
    }

    this.currentScenario = this.getEmptyScenario();
  }

  handleEdit(scenario: TestScenario): void {
    this.currentScenario = { ...scenario };
    this.editingId = scenario.id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handleDelete(id: number): void {
    if (confirm('Are you sure you want to delete this scenario?')) {
      this.scenarios = this.scenarios.filter(s => s.id !== id);
    }
  }

  handleCancel(): void {
    this.currentScenario = this.getEmptyScenario();
    this.editingId = null;
    this.errors = {};
  }

  getStatusBadge(expected: string, actual: string): 'pass' | 'fail' | null {
    if (!actual) return null;
    return expected === actual ? 'pass' : 'fail';
  }

  navigateToRunner(): void {
    this.router.navigate(['/runner']);
  }

  exportScenarios(): void {
    const dataStr = JSON.stringify(this.scenarios, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test-scenarios-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  importScenarios(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const imported = JSON.parse(e.target.result);
          if (Array.isArray(imported)) {
            this.scenarios = [...this.scenarios, ...imported];
            alert(`Successfully imported ${imported.length} scenarios`);
          }
        } catch (error) {
          alert('Error parsing JSON file');
        }
      };
      reader.readAsText(file);
    }
  }
}