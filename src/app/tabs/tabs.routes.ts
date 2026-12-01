import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'overview',
        loadComponent: () => import('../overview/overview.page').then((m) => m.OverviewPage),
      },
      {
        path: 'overview/new-post',
        loadComponent: () => import('../post-form/post-form.page').then((m) => m.PostFormPage),
      },
      {
        path: 'events',
        loadComponent: () => import('../events/events.page').then((m) => m.EventsPage),
      },
      {
        // Musí být před 'events/:id', jinak by se 'new' bralo jako ID akce.
        path: 'events/new',
        loadComponent: () => import('../event-form/event-form.page').then((m) => m.EventFormPage),
      },
      {
        path: 'events/:id',
        loadComponent: () =>
          import('../event-detail/event-detail.page').then((m) => m.EventDetailPage),
      },
      {
        path: 'events/:id/edit',
        loadComponent: () => import('../event-form/event-form.page').then((m) => m.EventFormPage),
      },
      {
        path: 'payments',
        loadComponent: () => import('../payments/payments.page').then((m) => m.PaymentsPage),
      },
      {
        path: 'payments/new',
        loadComponent: () =>
          import('../payment-form/payment-form.page').then((m) => m.PaymentFormPage),
      },
      {
        path: 'payments/:id',
        loadComponent: () =>
          import('../payment-detail/payment-detail.page').then((m) => m.PaymentDetailPage),
      },
      {
        path: 'team',
        loadComponent: () => import('../team/team.page').then((m) => m.TeamPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('../profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: '',
        redirectTo: '/tabs/overview',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: '/tabs/overview',
    pathMatch: 'full',
  },
];
