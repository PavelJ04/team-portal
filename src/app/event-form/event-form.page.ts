import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { EventType, TeamEventInput } from '../models/team-event';
import { EVENT_TYPE_LABELS, fromLocalInputValue, toLocalInputValue } from '../models/team-event';
import { EventService } from '../services/event.service';
import { NotifyService } from '../services/notify.service';
import { PlayerService } from '../services/player.service';

/** Formulář pro založení nové akce i úpravu existující (podle parametru `id` v adrese). */
@Component({
  selector: 'app-event-form',
  templateUrl: 'event-form.page.html',
  styleUrls: ['event-form.page.scss'],
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
})
export class EventFormPage {
  readonly eventService = inject(EventService);
  readonly playerService = inject(PlayerService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);

  /** ID upravované akce; null při zakládání nové. */
  readonly eventId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  readonly backHref = this.eventId === null ? '/tabs/events' : `/tabs/events/${this.eventId}`;

  readonly types: { value: EventType; label: string }[] = [
    { value: 'training', label: EVENT_TYPE_LABELS.training },
    { value: 'match', label: EVENT_TYPE_LABELS.match },
    { value: 'other', label: EVENT_TYPE_LABELS.other },
  ];

  /** Formulář je připravený k vyplnění (při úpravě až po načtení akce). */
  readonly ready = signal(false);
  readonly notFound = signal(false);
  readonly busy = signal(false);
  readonly errorMessage = signal('');

  type: EventType = 'training';
  title = '';
  startsAtLocal = '';
  place = '';
  city = '';
  note = '';

  constructor() {
    if (this.eventId === null) {
      this.startsAtLocal = toLocalInputValue(this.defaultStart());
      this.ready.set(true);
    }

    // Při úpravě předvyplníme formulář jednou, jakmile jsou akce načtené.
    effect(() => {
      if (this.eventId === null || this.ready() || !this.eventService.initialized()) {
        return;
      }

      const event = this.eventService.events().find((item) => item.id === this.eventId);
      if (!event) {
        this.notFound.set(true);
        return;
      }

      this.type = event.type;
      this.title = event.title;
      this.startsAtLocal = toLocalInputValue(event.startsAt);
      this.place = event.place;
      this.city = event.city;
      this.note = event.note;
      this.ready.set(true);
    });
  }

  async submit(form: NgForm): Promise<void> {
    const title = this.title.trim();
    const place = this.place.trim();
    const startsAt = fromLocalInputValue(this.startsAtLocal);

    if (form.invalid || !title || !place || startsAt === null) {
      this.errorMessage.set('Vyplňte název, datum, čas a místo konání.');
      return;
    }

    if (this.busy()) {
      return;
    }

    const input: TeamEventInput = {
      type: this.type,
      title,
      startsAt,
      place,
      city: this.city.trim(),
      note: this.note.trim(),
    };

    this.errorMessage.set('');
    this.busy.set(true);

    try {
      // Na potvrzení serverem nečekáme: změna se v zařízení projeví hned a bez připojení se odešle později.
      if (this.eventId === null) {
        const { id, saved } = this.eventService.create(input);
        saved.catch((error: unknown) => this.reportSaveError(error));
        await this.notify.success('Akce byla vytvořena.');
        await this.router.navigateByUrl(`/tabs/events/${id}`, { replaceUrl: true });
      } else {
        this.eventService.update(this.eventId, input).catch((error: unknown) => this.reportSaveError(error));
        await this.notify.success('Změny byly uloženy.');
        await this.router.navigateByUrl(`/tabs/events/${this.eventId}`, { replaceUrl: true });
      }
    } finally {
      this.busy.set(false);
    }
  }

  private reportSaveError(error: unknown): void {
    console.error(error);
    void this.notify.error('Akci se nepodařilo uložit. Zakládat a upravovat akce smí jen trenér.');
  }

  /** Výchozí začátek nové akce: zítra v 18:00. */
  private defaultStart(): Date {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    date.setHours(18, 0, 0, 0);
    return date;
  }
}
