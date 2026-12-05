import { Injectable, effect, inject } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { reminderId, reminderTime } from '../models/reminder';
import { formatEventDate, formatPlace } from '../models/team-event';

import { EventService } from './event.service';
import { FirebaseAuthService } from './firebase-auth.service';
import { SettingsService } from './settings.service';

interface PlannedReminder {
  id: number;
  title: string;
  body: string;
  at: Date;
}

/**
 * Připomínky akcí přes Capacitor LocalNotifications (nativní API zařízení).
 * Kdykoli se změní akce nebo odpovědi, naplánuje notifikaci na každou akci,
 * kde hráč potvrdil „Přijdu“, a zruší připomínky, které už neplatí.
 */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly auth = inject(FirebaseAuthService);
  private readonly eventService = inject(EventService);
  private readonly settings = inject(SettingsService);

  /** Klíč posledního naplánovaného stavu, aby se stejné připomínky neplánovaly znovu. */
  private lastKey = '';
  /** Plánování běží postupně, nikdy dvakrát najednou. */
  private queue: Promise<void> = Promise.resolve();

  constructor() {
    effect(() => {
      const planned = this.settings.reminders() ? this.plannedReminders() : [];
      const key = planned.map((item) => `${item.id}@${item.at.getTime()}`).join('|');

      if (key !== this.lastKey) {
        this.lastKey = key;
        this.queue = this.queue
          .then(() => this.sync(planned))
          .catch((error: unknown) => console.error('Připomínky se nepodařilo naplánovat.', error));
      }
    });
  }

  /** Požádá o povolení notifikací a zapne připomínky. Vrací false, pokud uživatel povolení odmítl. */
  async enable(): Promise<boolean> {
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') {
      return false;
    }

    await this.settings.setReminders(true);
    return true;
  }

  async disable(): Promise<void> {
    await this.settings.setReminders(false);
  }

  private plannedReminders(): PlannedReminder[] {
    const uid = this.auth.userId();
    if (uid === null) {
      return [];
    }

    const result: PlannedReminder[] = [];
    for (const event of this.eventService.upcoming()) {
      const at = reminderTime(event.startsAt);
      if (event.responses[uid]?.status === 'yes' && at !== null) {
        result.push({
          id: reminderId(event.id),
          title: `Za 2 hodiny: ${event.title}`,
          body: `${formatEventDate(event.startsAt)}, ${formatPlace(event)}`,
          at,
        });
      }
    }

    return result;
  }

  private async sync(planned: PlannedReminder[]): Promise<void> {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((item) => ({ id: item.id })),
      });
    }

    if (planned.length === 0) {
      return;
    }

    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') {
      return;
    }

    await LocalNotifications.schedule({
      notifications: planned.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        schedule: { at: item.at, allowWhileIdle: true },
      })),
    });
  }
}
