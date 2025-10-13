import { Component, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as XLSX from 'xlsx';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { SelectionModel } from '@angular/cdk/collections';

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
  isRunning?: boolean;
  executionTime?: number;
  testResult?: 'PASS' | 'FAIL' | null;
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
  imports: [
    CommonModule, 
    FormsModule, 
    MatInputModule, 
    MatFormFieldModule, 
    MatTableModule, 
    MatSortModule, 
    MatPaginatorModule,
    MatCheckboxModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatChipsModule
  ],
  templateUrl: './test-scenario.component.html',
  styleUrls: ['./test-scenario.component.css']
})
export class TestScenarioComponent implements AfterViewInit {
  displayedColumns = ['select', 'id', 'paymentSystem', 'api', 'scenarioDescription', 'expectedResponse', 'actualResponse', 'result', 'actions'];
  dataSource: MatTableDataSource<TestScenario> = new MatTableDataSource([] as TestScenario[]);
  selection = new SelectionModel<TestScenario>(true, []);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  currentScenario: TestScenario = this.getEmptyScenario();
  editingId: number | null = null;
  errors: { [key: string]: string } = {};
  isRunningGroup = false;
  filterValue = '';

  // Summary statistics
  totalRun = 0;
  totalPassed = 0;
  totalFailed = 0;

  constructor(private router: Router) {
    this.dataSource = new MatTableDataSource([
      {
        id: 1,
        paymentSystem: 'CORE',
        api: 'Account History',
        scenarioDescription: 'BALINQ request using Active Retail Account with Balance and no fees parameters',
        expectedResponse: '12015 - Invalid technical data',
        status: '',
        actualResponse: '',
        requestId: '',
        sampleRequest: '',
        isRunning: false,
        testResult: 'PASS'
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
        sampleRequest: '',
        isRunning: false,
        testResult: 'FAIL'
      }
    ] as TestScenario[]);
  }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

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
      sampleRequest: '',
      isRunning: false,
      testResult: null
    };
  }

  // ========== FILTER & SELECTION ==========
  
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.filterValue = filterValue.trim().toLowerCase();
    this.dataSource.filter = this.filterValue;

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSource.data.length;
    return numSelected === numRows;
  }

  toggleAllRows() {
    if (this.isAllSelected()) {
      this.selection.clear();
      return;
    }
    this.selection.select(...this.dataSource.data);
  }

  selectAllFiltered() {
    this.selection.clear();
    const filteredData = this.getFilteredData();
    this.selection.select(...filteredData);
  }

  getFilteredData(): TestScenario[] {
    if (!this.dataSource.filteredData) {
      return this.dataSource.data;
    }
    return this.dataSource.filteredData;
  }

  checkboxLabel(row?: TestScenario): string {
    if (!row) {
      return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
    }
    return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${row.id}`;
  }

  // ========== TEST EXECUTION ==========

  runSingleTest(scenario: TestScenario): void {
    if (scenario.isRunning) return;

    scenario.isRunning = true;
    scenario.testResult = null;

    // Simulate API call - Replace with actual API call
    setTimeout(() => {
      const executionTime = Math.floor(Math.random() * 2000) + 500;
      const success = Math.random() > 0.3;

      scenario.actualResponse = success ? scenario.expectedResponse : '12001 - Error occurred';
      scenario.requestId = `req-${scenario.id}-${Date.now()}`;
      scenario.status = success ? 'Completed' : 'Failed';
      scenario.executionTime = executionTime;
      scenario.testResult = success ? 'PASS' : 'FAIL';
      scenario.isRunning = false;

      this.updateStatistics();
      this.dataSource._updateChangeSubscription();
    }, 1500);
  }

  runSelectedTests(): void {
    const selected = this.selection.selected;
    
    if (selected.length === 0) {
      alert('Please select at least one test scenario to run');
      return;
    }

    if (confirm(`Run ${selected.length} selected test(s)?`)) {
      this.isRunningGroup = true;
      
      selected.forEach((scenario, index) => {
        setTimeout(() => {
          this.runSingleTest(scenario);
          
          if (index === selected.length - 1) {
            setTimeout(() => {
              this.isRunningGroup = false;
              this.showGroupTestSummary(selected);
            }, 2000);
          }
        }, index * 500);
      });
    }
  }

  runFilteredTests(): void {
    const filtered = this.getFilteredData();
    
    if (filtered.length === 0) {
      alert('No tests match the current filter');
      return;
    }

    if (confirm(`Run all ${filtered.length} filtered test(s)?`)) {
      this.selection.clear();
      this.selection.select(...filtered);
      this.runSelectedTests();
    }
  }

  showGroupTestSummary(scenarios: TestScenario[]): void {
    const passed = scenarios.filter(s => s.testResult === 'PASS').length;
    const failed = scenarios.filter(s => s.testResult === 'FAIL').length;
    const total = scenarios.length;
    
    alert(
      `Test Execution Complete!\n\n` +
      `Total: ${total}\n` +
      `Passed: ${passed}\n` +
      `Failed: ${failed}\n` +
      `Success Rate: ${Math.round((passed / total) * 100)}%`
    );
  }

  updateStatistics(): void {
    const allData = this.dataSource.data;
    this.totalRun = allData.filter(s => s.testResult !== null).length;
    this.totalPassed = allData.filter(s => s.testResult === 'PASS').length;
    this.totalFailed = allData.filter(s => s.testResult === 'FAIL').length;
  }

  clearAllResults(): void {
    if (confirm('Clear all test results?')) {
      this.dataSource.data.forEach(scenario => {
        scenario.actualResponse = '';
        scenario.status = '';
        scenario.requestId = '';
        scenario.testResult = null;
        scenario.executionTime = undefined;
      });
      
      this.updateStatistics();
      this.dataSource._updateChangeSubscription();
    }
  }

  // ========== FORM MANAGEMENT ==========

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

  handleSubmit(): void {
    if (!this.validateForm()) return;

    if (this.editingId) {
      this.dataSource.data = this.dataSource.data.map(s => 
        s.id === this.editingId ? { ...this.currentScenario, id: this.editingId, isRunning: false, testResult: null } : s
      );
      this.editingId = null;
    } else {
      const newScenario: TestScenario = {
        ...this.currentScenario,
        id: Date.now(),
        isRunning: false,
        testResult: null
      };
      this.dataSource.data = [...this.dataSource.data, newScenario];
    }
    
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
    this.currentScenario = this.getEmptyScenario();
  }

  handleEdit(scenario: TestScenario): void {
    this.currentScenario = { ...scenario };
    this.editingId = scenario.id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  handleDelete(id: number): void {
    if (confirm('Are you sure you want to delete this scenario?')) {
      this.dataSource.data = this.dataSource.data.filter(s => s.id !== id);
      this.updateStatistics();
    }
  }

  handleCancel(): void {
    this.currentScenario = this.getEmptyScenario();
    this.editingId = null;
    this.errors = {};
  }

  // ========== IMPORT/EXPORT ==========

  exportScenarios(): void {
    const dataStr = JSON.stringify(this.dataSource.data, null, 2);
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
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    if (!['xls', 'xlsx', 'xlsm'].includes(fileExtension || '')) {
      alert('Please upload an Excel file (.xls, .xlsx, or .xlsm)');
      event.target.value = '';
      return;
    }

    this.importFromExcel(file);
    event.target.value = '';
  }

  private importFromExcel(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
          raw: false,
          defval: ''
        });
        
        if (jsonData.length === 0) {
          alert('The Excel file is empty. Please add test scenarios.');
          return;
        }
        
        const cleanedData = this.normalizeHeaders(jsonData);
        const scenarios = this.transformExcelToScenarios(cleanedData);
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
    // Determine next numeric ID after existing numeric IDs in the current data
    const existingIds = (this.dataSource?.data || [])
      .map(d => Number(d.id))
      .filter(n => !isNaN(n) && isFinite(n) && n >= 0);
    const maxExistingId = existingIds.length ? Math.max(...existingIds) : 0;
    const startId = maxExistingId + 1;

    return jsonData.map((row: any, index: number) => ({
      id: startId + index,
      paymentSystem: this.cleanValue(row['Payment System'] || row['paymentSystem'] || ''),
      api: this.cleanValue(row['API'] || row['api'] || ''),
      scenarioDescription: this.cleanValue(row['Scenario Description'] || row['scenarioDescription'] || ''),
      expectedResponse: this.cleanValue(row['Expected Response'] || row['expectedResponse'] || ''),
      status: this.cleanValue(row['Status'] || row['status'] || ''),
      actualResponse: this.cleanValue(row['Actual Response'] || row['actualResponse'] || ''),
      requestId: this.cleanValue(row['Request ID'] || row['requestId'] || ''),
      sampleRequest: this.cleanValue(row['Sample Request'] || row['sampleRequest'] || ''),
      isRunning: false,
      testResult: null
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
      const rowNumber = index + 2;
      const rowErrors: ImportValidationError[] = [];
      
      if (!scenario.paymentSystem || scenario.paymentSystem === '') {
        rowErrors.push({ row: rowNumber, field: 'Payment System', message: 'Payment System is required' });
      }
      
      if (!scenario.api || scenario.api === '') {
        rowErrors.push({ row: rowNumber, field: 'API', message: 'API is required' });
      }
      
      if (!scenario.scenarioDescription || scenario.scenarioDescription === '') {
        rowErrors.push({ row: rowNumber, field: 'Scenario Description', message: 'Scenario Description is required' });
      }
      
      if (!scenario.expectedResponse || scenario.expectedResponse === '') {
        rowErrors.push({ row: rowNumber, field: 'Expected Response', message: 'Expected Response is required' });
      }
      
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
      this.dataSource.data = [...this.dataSource.data, ...result.scenarios];
      [this.dataSource.paginator, this.dataSource.sort] = [this.paginator, this.sort];
      alert(`✅ Successfully imported ${result.imported} scenario(s)`);
    } else if (result.scenarios.length > 0) {
      const proceed = confirm(
        `⚠️ Found ${result.errors.length} validation error(s).\n\n` +
        `${result.scenarios.length} valid scenario(s) found.\n\n` +
        `Do you want to see the errors?`
      );
      
      if (proceed) {
        this.showValidationErrors(result.errors);
      }
      
      const importValid = confirm(`Import ${result.scenarios.length} valid scenario(s)?`);
      
      if (importValid) {
        this.dataSource.data = [...this.dataSource.data, ...result.scenarios];
        [this.dataSource.paginator, this.dataSource.sort] = [this.paginator, this.sort];
        alert(`✅ Imported ${result.scenarios.length} valid scenario(s)`);
      }
    } else {
      alert(`❌ Import failed. All ${result.errors.length} scenario(s) have validation errors.`);
      this.showValidationErrors(result.errors);
    }
  }

  private showValidationErrors(errors: ImportValidationError[]): void {
    const errorMessage = errors
      .slice(0, 10)
      .map(err => `Row ${err.row}, ${err.field}: ${err.message}`)
      .join('\n');
    
    const moreErrors = errors.length > 10 ? `\n\n... and ${errors.length - 10} more error(s)` : '';
    
    alert(`Validation Errors:\n\n${errorMessage}${moreErrors}`);
    console.table(errors);
  }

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
      { wch: 20 }, // Scenario Description
      { wch: 35 }, // Expected Response
      { wch: 15 }, // Status
      { wch: 35 }, // Actual Response
      { wch: 35 }, // Request ID
      //{ wch: 40 }  // Sample Request
    ];
    
    XLSX.writeFile(workbook, 'test-scenarios-template.xlsx');
  }
}

