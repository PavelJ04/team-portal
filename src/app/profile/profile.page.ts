import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import {
  AlertController,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, trashOutline } from 'ionicons/icons';

import { PlayerAvatarComponent } from '../components/player-avatar/player-avatar.component';
import { TeamBadgeComponent } from '../components/team-badge/team-badge.component';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';
import { POSITIONS, ROLE_LABELS } from '../models/player';
import { REMINDER_MINUTES_BEFORE } from '../models/reminder';
import { EventService } from '../services/event.service';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { NotifyService } from '../services/notify.service';
import { PlayerService } from '../services/player.service';
import { ProfilePhotoService } from '../services/profile-photo.service';
import { ReminderService } from '../services/reminder.service';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  styleUrls: ['profile.page.scss'],
  imports: [
    TeamBadgeComponent,
    ThemeToggleComponent,
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonList,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
    PlayerAvatarComponent,
  ],
})
export class ProfilePage {
  readonly auth = inject(FirebaseAuthService);
  readonly playerService = inject(PlayerService);
  readonly settings = inject(SettingsService);
  private readonly eventService = inject(EventService);
  private readonly notify = inject(NotifyService);
  private readonly photoService = inject(ProfilePhotoService);
  private readonly reminderService = inject(ReminderService);
  private readonly alertController = inject(AlertController);

  readonly positions = POSITIONS;
  readonly roleLabels = ROLE_LABELS;
  readonly reminderHours = REMINDER_MINUTES_BEFORE / 60;
  readonly photoBusy = signal(false);
  readonly signingOut = signal(false);
  /** UID profilu, kterým je formulář předvyplněný; brání přepsání rozepsaných změn. */
  private readonly loadedFor = signal<string | null>(null);

  name = '';
  jerseyNumber: number | string | null = null;
  position = '';

  /** Statistika docházky přihlášeného hráče. */
  readonly stats = computed(() => {
    const uid = this.auth.userId();
    const statusOf = (responses: Record<string, { status: string }>): string | null =>
      uid === null ? null : (responses[uid]?.status ?? null);

    const past = this.eventService.past();
    const upcoming = this.eventService.upcoming();

    return {
      pastTotal: past.length,
      attended: past.filter((event) => statusOf(event.responses) === 'yes').length,
      upcomingTotal: upcoming.length,
      confirmed: upcoming.filter((event) => statusOf(event.responses) === 'yes').length,
      unanswered: upcoming.filter((event) => statusOf(event.responses) === null).length,
    };
  });

  constructor() {
    addIcons({ cameraOutline, trashOutline });

    effect(() => {
      const me = this.playerService.me();
      if (me !== null && this.loadedFor() !== me.uid) {
        this.name = me.name;
        this.jerseyNumber = me.number;
        this.position = me.position;
        this.loadedFor.set(me.uid);
      }
    });
  }

  save(form: NgForm): void {
    const name = this.name.trim();
    if (form.invalid || !name) {
      return;
    }

    // Změna se v zařízení projeví hned; bez připojení se na server odešle později.
    this.playerService
      .saveProfile({ name, number: this.parseNumber(), position: this.position })
      .catch((error: unknown) => {
        console.error(error);
        void this.notify.error('Profil se nepodařilo uložit.');
      });

    void this.notify.success('Profil byl uložen.');
  }

  async changePhoto(): Promise<void> {
    if (this.photoBusy()) {
      return;
    }

    this.photoBusy.set(true);

    try {
      const photo = await this.photoService.take();
      if (photo !== null) {
        await this.playerService.savePhoto(photo);
        await this.notify.success('Fotka byla uložena.');
      }
    } catch (error) {
      console.error(error);
      await this.notify.error('Fotku se nepodařilo pořídit ani uložit.');
    } finally {
      this.photoBusy.set(false);
    }
  }

  removePhoto(): void {
    this.playerService.savePhoto(null).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Fotku se nepodařilo odebrat.');
    });
  }

  async onDarkModeChange(event: CustomEvent): Promise<void> {
    const detail = event.detail as { checked?: unknown };
    await this.settings.setDarkMode(detail.checked === true);
  }

  async onRemindersChange(event: CustomEvent): Promise<void> {
    const detail = event.detail as { checked?: unknown };
    const toggle = event.target as HTMLIonToggleElement | null;

    try {
      if (detail.checked !== true) {
        await this.reminderService.disable();
        return;
      }

      const enabled = await this.reminderService.enable();
      if (!enabled) {
        if (toggle) {
          toggle.checked = false;
        }
        await this.notify.error('Bez povolení notifikací nelze připomínky posílat.');
      }
    } catch (error) {
      console.error(error);
      if (toggle) {
        toggle.checked = false;
      }
      await this.notify.error('Připomínky se nepodařilo zapnout.');
    }
  }

  async confirmLogout(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Odhlásit se?',
      message: 'Pro další použití aplikace se budete muset znovu přihlásit.',
      buttons: [
        { text: 'Zrušit', role: 'cancel' },
        {
          text: 'Odhlásit',
          role: 'destructive',
          handler: () => {
            void this.logout();
          },
        },
      ],
    });

    await alert.present();
  }

  private async logout(): Promise<void> {
    if (this.signingOut()) {
      return;
    }

    this.signingOut.set(true);

    try {
      await this.reminderService.disable();
      await this.auth.logout();
    } catch (error) {
      console.error(error);
      await this.notify.error('Odhlášení se nezdařilo. Zkuste to znovu.');
    } finally {
      this.signingOut.set(false);
    }
  }

  /** Číslo dresu 0–99; prázdná nebo neplatná hodnota se uloží jako null. */
  private parseNumber(): number | null {
    if (this.jerseyNumber === null || this.jerseyNumber === '') {
      return null;
    }

    const value = Number(this.jerseyNumber);
    return Number.isInteger(value) && value >= 0 && value <= 99 ? value : null;
  }
}
