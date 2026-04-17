import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { Login } from './features/auth/login/login';
import { DashboardShell } from './features/dashboard/dashboard-shell/dashboard-shell';
import { Chairside } from './features/sessions/chairside/chairside';
import { Homeside } from './features/sessions/homeside/homeside';
import { PatientsList } from './features/patients/patients-list/patients-list';
import { PatientDetail } from './features/patients/patient-detail/patient-detail';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'login', component: Login },
  {
    path: 'dashboard',
    component: DashboardShell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'patients' },
      { path: 'chairside', component: Chairside },
      { path: 'homeside', component: Homeside },
      { path: 'patients', component: PatientsList },
      { path: 'patients/:id', component: PatientDetail },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
