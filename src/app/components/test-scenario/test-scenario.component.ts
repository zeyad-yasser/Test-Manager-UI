import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as XLSX from 'xlsx';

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

interface ImportValidationError {
  row: number;
  field: string;
  message: string;
}

interface ImportResult {
  success: boolean;
  imported: number;
  errors: ImportValidationError[];
  scenarios: TestScenario[];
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

  // Excel Import - Main Entry Point
  importScenarios(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    // Only accept Excel files
    if (!['xls', 'xlsx', 'xlsm'].includes(fileExtension || '')) {
      alert('Please upload an Excel file (.xls, .xlsx, or .xlsm)');
      event.target.value = '';
      return;
    }

    this.importFromExcel(file);
    
    // Reset the file input
    event.target.value = '';
  }

  private importFromExcel(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get the first sheet
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Transform Excel to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
          raw: false,  // Convert everything to strings
          defval: ''   // Default value for empty cells
        });
        
        if (jsonData.length === 0) {
          alert('The Excel file is empty. Please add test scenarios.');
          return;
        }
        
        // Clean up headers (remove trailing/leading spaces from keys)
        const cleanedData = this.normalizeHeaders(jsonData);
        
        // Map Excel rows to scenario objects
        const scenarios = this.transformExcelToScenarios(cleanedData);
        
        // Validate and import
        const result = this.validateAndImportScenarios(scenarios);
        this.handleImportResult(result);
        
      } catch (error) {
        console.error('Excel import error:', error);
        alert('Error reading Excel file. Please ensure it has the correct format.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  private normalizeHeaders(data: any[]): any[] {
    return data.map(row => {
      const normalizedRow: any = {};
      Object.keys(row).forEach(key => {
        const trimmedKey = key.trim();
        normalizedRow[trimmedKey] = row[key];
      });
      return normalizedRow;
    });
  }

  private transformExcelToScenarios(jsonData: any[]): any[] {
    return jsonData.map((row: any, index: number) => ({
      id: Date.now() + index, // Generate unique ID
      paymentSystem: this.cleanValue(
        row['Payment System'] || row['paymentSystem'] || row['payment_system'] || ''
      ),
      api: this.cleanValue(
        row['API'] || row['api'] || ''
      ),
      scenarioDescription: this.cleanValue(
        row['Scenario Description'] || row['scenarioDescription'] || row['scenario_description'] || ''
      ),
      expectedResponse: this.cleanValue(
        row['Expected Response'] || row['expectedResponse'] || row['expected_response'] || ''
      ),
      status: this.cleanValue(
        row['Status'] || row['status'] || ''
      ),
      actualResponse: this.cleanValue(
        row['Actual Response'] || row['actualResponse'] || row['actual_response'] || ''
      ),
      requestId: this.cleanValue(
        row['Request ID'] || row['requestId'] || row['request_id'] || ''
      ),
      sampleRequest: this.cleanValue(
        row['Sample Request'] || row['sampleRequest'] || row['sample_request'] || ''
      )
    }));
  }

  private cleanValue(value: any): string {
    if (value === null || value === undefined) return '';
    return String(value).trim();
  }

  private validateAndImportScenarios(scenarios: any[]): ImportResult {
    const errors: ImportValidationError[] = [];
    const validScenarios: TestScenario[] = [];
    
    scenarios.forEach((scenario, index) => {
      const rowNumber = index + 2; // +2 because Excel rows start at 1 and we have a header
      const rowErrors: ImportValidationError[] = [];
      
      // Validate required fields
      if (!scenario.paymentSystem || scenario.paymentSystem === '') {
        rowErrors.push({
          row: rowNumber,
          field: 'Payment System',
          message: 'Payment System is required'
        });
      }
      
      if (!scenario.api || scenario.api === '') {
        rowErrors.push({
          row: rowNumber,
          field: 'API',
          message: 'API is required'
        });
      }
      
      if (!scenario.scenarioDescription || scenario.scenarioDescription === '') {
        rowErrors.push({
          row: rowNumber,
          field: 'Scenario Description',
          message: 'Scenario Description is required'
        });
      }
      
      if (!scenario.expectedResponse || scenario.expectedResponse === '') {
        rowErrors.push({
          row: rowNumber,
          field: 'Expected Response',
          message: 'Expected Response is required'
        });
      }
      
      // If no errors for this row, add to valid scenarios
      if (rowErrors.length === 0) {
        validScenarios.push(scenario);
      } else {
        errors.push(...rowErrors);
      }
    });
    
    return {
      success: errors.length === 0,
      imported: validScenarios.length,
      errors: errors,
      scenarios: validScenarios
    };
  }

  private handleImportResult(result: ImportResult): void {
    if (result.success) {
      // All scenarios imported successfully
      this.scenarios = [...this.scenarios, ...result.scenarios];
      alert(`✅ Successfully imported ${result.imported} scenario(s)`);
    } else if (result.scenarios.length > 0) {
      // Some scenarios valid, some had errors
      const proceed = confirm(
        `⚠️ Found ${result.errors.length} validation error(s).\n\n` +
        `${result.scenarios.length} valid scenario(s) found.\n\n` +
        `Do you want to see the errors?`
      );
      
      if (proceed) {
        this.showValidationErrors(result.errors);
      }
      
      const importValid = confirm(
        `Import ${result.scenarios.length} valid scenario(s)?`
      );
      
      if (importValid) {
        this.scenarios = [...this.scenarios, ...result.scenarios];
        alert(`✅ Imported ${result.scenarios.length} valid scenario(s)`);
      }
    } else {
      // No valid scenarios
      alert(`❌ Import failed. All ${result.errors.length} scenario(s) have validation errors.`);
      this.showValidationErrors(result.errors);
    }
  }

  private showValidationErrors(errors: ImportValidationError[]): void {
    const errorMessage = errors
      .slice(0, 10) // Show first 10 errors
      .map(err => `Row ${err.row}, ${err.field}: ${err.message}`)
      .join('\n');
    
    const moreErrors = errors.length > 10 ? 
      `\n\n... and ${errors.length - 10} more error(s)` : '';
    
    alert(`Validation Errors:\n\n${errorMessage}${moreErrors}`);
    
    // Log all errors to console for debugging
    console.table(errors);
  }

  // Export template Excel file for users
  exportTemplate(): void {
    const template = [
      {
        'Payment System': 'CORE',
        'API': 'Account History',
        'Scenario Description': 'BALINQ request using Active Retail Account with Balance and no fees',
        'Expected Response': '00000 - SUCCESS',
        'Status': '',
        'Actual Response': '',
        'Request ID': '',
        'Sample Request': ''
      },
      {
        'Payment System': 'CORE',
        'API': 'Balance Inquiry',
        'Scenario Description': 'Check account balance for active account',
        'Expected Response': '00000 - SUCCESS',
        'Status': 'Pending',
        'Actual Response': '',
        'Request ID': '',
        'Sample Request': '{"accountId": "123456"}'
      }
    ];
    
    const worksheet = XLSX.utils.json_to_sheet(template);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Test Scenarios');
    
    // Set column widths
    worksheet['!cols'] = [
      { wch: 18 }, // Payment System
      { wch: 20 }, // API
      { wch: 60 }, // Scenario Description
      { wch: 25 }, // Expected Response
      { wch: 15 }, // Status
      { wch: 25 }, // Actual Response
      { wch: 35 }, // Request ID
      { wch: 40 }  // Sample Request
    ];
    
    XLSX.writeFile(workbook, 'test-scenarios-template.xlsx');
  }
}


/*import { Component } from '@angular/core';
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
} */