import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { EventFormComponent } from './pages/events/event-form.component';
import { EventWorkspaceComponent } from './pages/events/event-workspace/event-workspace.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { PublicEventComponent } from './pages/public-event/public-event.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard],
  },
  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [guestGuard],
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  {
    path: 'events/new',
    component: EventFormComponent,
    canActivate: [authGuard],
  },
  {
    path: 'events/:id/edit',
    component: EventWorkspaceComponent,
    canActivate: [authGuard],
  },
  {
    path: 'event/:slug',
    component: PublicEventComponent,
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
