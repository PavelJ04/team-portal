import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { AttendanceButtonsComponent } from '../components/attendance-buttons/attendance-buttons.component';
import type { AttendanceStatus, TeamEvent } from '../models/team-event';
import { EVENT_TYPE_LABELS, formatPlace, daysFromToday, isUpcoming, localDateIso } from '../models/team-event';
import { EventDatePipe } from '../pipes/event-date.pipe';
import { EventService } from '../services/event.service';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { NotifyService } from '../services/notify.service';
import { PlayerService } from '../services/player.service';
import type { WeatherForecast } from '../services/weather-api.service';
import { WeatherApiService } from '../services/weather-api.service';

interface ResponseGroup {
  status: AttendanceStatus;
  label: string;
  names: string[];
}

type WeatherState = 'idle' | 'loading' | 'ready' | 'unavailable' | 'too-far' | 'error';

/** Open-Meteo vrací denní předpověď nejvýše na 16 dní včetně dneška. */
const FORECAST_DAYS = 15;

@Component({
  selector: 'app-event-detail',
  templateUrl: 'event-detail.page.html',
  styleUrls: ['event-detail.page.scss'],
  imports: [
    AttendanceButtonsComponent,
    EventDatePipe,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonSpinner,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
})
export class EventDetailPage {
  readonly eventService = inject(EventService);
  readonly playerService = inject(PlayerService);
  private readonly auth = inject(FirebaseAuthService);
  private readonly weatherApi = inject(WeatherApiService);
  private readonly notify = inject(NotifyService);
  private readonly alertController = inject(AlertController);
  private readonly router = inject(Router);
  private readonly eventId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly typeLabels = EVENT_TYPE_LABELS;
  readonly placeLabel = formatPlace;
  readonly weatherState = signal<WeatherState>('idle');
  readonly weather = signal<WeatherForecast | null>(null);

  /** Klíč posledního dotazu na počasí, aby se stejný dotaz neopakoval při každé změně akce. */
  private weatherKey = '';

  readonly event = computed(() => this.eventService.events().find((event) => event.id === this.eventId) ?? null);

  readonly upcoming = computed(() => {
    const event = this.event();
    return event !== null && isUpcoming(event);
  });

  readonly myStatus = computed<AttendanceStatus | null>(() => {
    const uid = this.auth.userId();
    const event = this.event();
    return uid === null || event === null ? null : (event.responses[uid]?.status ?? null);
  });

  readonly groups = computed<ResponseGroup[]>(() => {
    const event = this.event();
    if (event === null) {
      return [];
    }

    const responses = Object.values(event.responses);
    const namesFor = (status: AttendanceStatus): string[] =>
      responses
        .filter((response) => response.status === status)
        .map((response) => response.name)
        .sort((a, b) => a.localeCompare(b, 'cs'));

    return [
      { status: 'yes', label: 'Přijdou', names: namesFor('yes') },
      { status: 'maybe', label: 'Možná', names: namesFor('maybe') },
      { status: 'no', label: 'Nepřijdou', names: namesFor('no') },
    ];
  });

  /** Hráči ze soupisky, kteří se k akci ještě nevyjádřili. */
  readonly unanswered = computed(() => {
    const event = this.event();
    if (event === null) {
      return [];
    }

    return this.playerService
      .players()
      .filter((player) => !(player.uid in event.responses))
      .map((player) => player.name);
  });

  constructor() {
    effect(() => {
      const event = this.event();
      if (event === null) {
        return;
      }

      const key = `${event.city}|${localDateIso(event.startsAt)}`;
      if (key !== this.weatherKey) {
        this.weatherKey = key;
        void this.loadWeather(event);
      }
    });
  }

  respond(status: AttendanceStatus): void {
    this.eventService.respond(this.eventId, status).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Odpověď se nepodařilo uložit.');
    });
  }

  async confirmRemove(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Smazat akci?',
      message: 'Akce se smaže všem členům týmu včetně odpovědí.',
      buttons: [
        { text: 'Zrušit', role: 'cancel' },
        {
          text: 'Smazat',
          role: 'destructive',
          handler: () => {
            void this.remove();
          },
        },
      ],
    });

    await alert.present();
  }

  private async remove(): Promise<void> {
    this.eventService.remove(this.eventId).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Akci se nepodařilo smazat.');
    });

    await this.notify.success('Akce byla smazána.');
    await this.router.navigateByUrl('/tabs/events', { replaceUrl: true });
  }

  private async loadWeather(event: TeamEvent): Promise<void> {
    const date = localDateIso(event.startsAt);
    const days = daysFromToday(date);
    this.weather.set(null);

    if (!event.city || days < 0) {
      this.weatherState.set('idle');
      return;
    }

    if (days > FORECAST_DAYS) {
      this.weatherState.set('too-far');
      return;
    }

    this.weatherState.set('loading');

    try {
      const forecast = await this.weatherApi.getForecast(event.city, date);
      this.weather.set(forecast);
      this.weatherState.set(forecast === null ? 'unavailable' : 'ready');
    } catch (error) {
      console.error(error);
      this.weatherState.set('error');
    }
  }
}
