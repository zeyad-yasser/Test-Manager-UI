// src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'scenarios',
    pathMatch: 'full'
  },
  {
    path: 'scenarios',
    loadComponent: () => import('./components/test-scenario/test-scenario.component')
      .then(m => m.TestScenarioComponent)
  },
  {
    path: 'runner',
    loadComponent: () => import('./components/test-runner/test-runner.component')
      .then(m => m.TestRunnerComponent)
  },
  {
    path: 'results',
    loadComponent: () => import('./components/test-results/test-results.component')
      .then(m => m.TestResultsComponent)
  },
  {
    path: '**',
    redirectTo: 'scenarios'
  }
];