import { Component, inject } from '@angular/core';
import { IonButton, IonButtons, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { moonOutline, sunnyOutline } from 'ionicons/icons';

import { SettingsService } from '../../services/settings.service';

/** Tlačítko v horní liště pro přepnutí denního a nočního (tmavého) režimu. */
@Component({
  selector: 'app-theme-toggle',
  template: `
    <ion-buttons>
      <ion-button
        [attr.aria-label]="settings.darkMode() ? 'Přepnout na denní režim' : 'Přepnout na noční režim'"
        [attr.aria-pressed]="settings.darkMode()"
        (click)="toggle()"
      >
        @if (settings.darkMode()) {
          <ion-icon slot="icon-only" name="sunny-outline" aria-hidden="true"></ion-icon>
        } @else {
          <ion-icon slot="icon-only" name="moon-outline" aria-hidden="true"></ion-icon>
        }
      </ion-button>
    </ion-buttons>
  `,
  styles: `
    :host {
      display: flex;
      padding-inline-end: 4px;
    }

    // Nová ikona se při přepnutí pootočí, aby bylo vidět, že se režim změnil.
    ion-icon {
      animation: tp-spin-in 0.45s var(--tp-ease);
    }

    @keyframes tp-spin-in {
      from {
        opacity: 0;
        transform: rotate(-90deg) scale(0.6);
      }
    }
  `,
  imports: [IonButton, IonButtons, IonIcon],
})
export class ThemeToggleComponent {
  readonly settings = inject(SettingsService);

  constructor() {
    addIcons({ moonOutline, sunnyOutline });
  }

  toggle(): void {
    // Krátce zapne plynulý přechod barev, aby se režim nepřepnul skokem.
    const root = document.documentElement;
    root.classList.add('tp-theme-switching');
    window.setTimeout(() => root.classList.remove('tp-theme-switching'), 450);
    void this.settings.setDarkMode(!this.settings.darkMode());
  }
}
