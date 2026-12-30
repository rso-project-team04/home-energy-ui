import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login.component';
import { DevicesComponent } from './pages/devices-page/devices.component';
import { UsageComponent } from './pages/usage-page/usage.component';
import { AutomationComponent } from './pages/automation.component';
import { InsightsComponent } from './pages/insights.component';

export const routes: Routes = [
  { path: 'login', redirectTo: 'devices', pathMatch: 'full' },
  {
    path: '',
    component: ShellComponent,
    // canActivate: [authGuard], // Temporarily disabled
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'devices' },
      { path: 'devices', component: DevicesComponent },
      { path: 'usage', component: UsageComponent },
      { path: 'automation', component: AutomationComponent },
      { path: 'insights', component: InsightsComponent }
    ]
  },
  // { path: 'login', component: LoginComponent },
  // { path: '', component: ShellComponent, canActivate: [authGuard], children: [
  //   { path: '', pathMatch: 'full', redirectTo: 'devices' },
  //   { path: 'devices', component: DevicesComponent },
  //   { path: 'usage', component: UsageComponent },
  //   { path: 'automation', component: AutomationComponent },
  //   { path: 'insights', component: InsightsComponent }
  // ]},
  { path: '**', redirectTo: '' },
  // { path: 'login', redirectTo: '' }
];
