import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, locationOutline } from 'ionicons/icons';

import { AttendanceButtonsComponent } from '../components/attendance-buttons/attendance-buttons.component';
import { TeamBadgeComponent } from '../components/team-badge/team-badge.component';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';
import type { AttendanceStatus, AttendanceSummary, TeamEvent } from '../models/team-event';
import { EVENT_TYPE_LABELS, formatPlace, summarize } from '../models/team-event';
import { EventDatePipe } from '../pipes/event-date.pipe';
import { EventService } from '../services/event.service';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { NotifyService } from '../services/notify.service';
import { PlayerService } from '../services/player.service';

type EventFilter = 'upcoming' | 'past';

@Component({
  selector: 'app-events',
  templateUrl: 'events.page.html',
  styleUrls: ['events.page.scss'],
  imports: [
    TeamBadgeComponent,
    ThemeToggleComponent,
    AttendanceButtonsComponent,
    EventDatePipe,
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
})
export class EventsPage {
  readonly eventService = inject(EventService);
  readonly playerService = inject(PlayerService);
  private readonly auth = inject(FirebaseAuthService);
  private readonly notify = inject(NotifyService);

  readonly typeLabels = EVENT_TYPE_LABELS;
  readonly placeLabel = formatPlace;
  readonly filter = signal<EventFilter>('upcoming');

  readonly visibleEvents = computed(() =>
    this.filter() === 'upcoming' ? this.eventService.upcoming() : this.eventService.past(),
  );

  constructor() {
    addIcons({ add, locationOutline });
  }

  onFilterChange(event: CustomEvent): void {
    const detail = event.detail as { value?: unknown };
    this.filter.set(detail.value === 'past' ? 'past' : 'upcoming');
  }

  myStatus(event: TeamEvent): AttendanceStatus | null {
    const uid = this.auth.userId();
    return uid === null ? null : (event.responses[uid]?.status ?? null);
  }

  summary(event: TeamEvent): AttendanceSummary {
    return summarize(event);
  }

  /** Odpověď se v zařízení projeví hned; na server se odešle i později, pokud je appka offline. */
  respond(event: TeamEvent, status: AttendanceStatus): void {
    this.eventService.respond(event.id, status).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Odpověď se nepodařilo uložit.');
    });
  }
}
