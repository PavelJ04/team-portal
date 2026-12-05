import type { OnInit } from '@angular/core';
import { Component, effect, inject } from '@angular/core';
import { IonApp, IonContent, IonRouterOutlet, IonSpinner, ToastController } from '@ionic/angular';

import { LoginComponent } from './components/login/login.component';
import { FirebaseAuthService } from './services/firebase-auth.service';
import { NetworkService } from './services/network.service';
import { ReminderService } from './services/reminder.service';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [IonApp, IonContent, IonRouterOutlet, IonSpinner, LoginComponent],
})
export class AppComponent implements OnInit {
  readonly auth = inject(FirebaseAuthService);
  private readonly settings = inject(SettingsService);
  private readonly network = inject(NetworkService);
  private readonly toastController = inject(ToastController);
  private offlineToast: HTMLIonToastElement | null = null;

  constructor() {
    // Služba připomínek běží po celou dobu aplikace a sama plánuje notifikace.
    inject(ReminderService);

    effect(() => {
      void this.showOfflineState(!this.network.online());
    });
  }

  async ngOnInit(): Promise<void> {
    await this.settings.initialize();
  }

  /** Bez připojení zobrazí trvalé upozornění; po připojení ho skryje. */
  private async showOfflineState(offline: boolean): Promise<void> {
    if (offline && this.offlineToast === null) {
      const toast = await this.toastController.create({
        message: 'Jste offline. Zobrazují se uložená data, změny se odešlou po připojení.',
        color: 'medium',
        position: 'top',
      });
      this.offlineToast = toast;
      await toast.present();

      // Připojení se mohlo obnovit během zobrazování upozornění.
      if (this.network.online()) {
        await this.showOfflineState(false);
      }
    } else if (!offline && this.offlineToast !== null) {
      const toast = this.offlineToast;
      this.offlineToast = null;
      await toast.dismiss();
    }
  }
}
