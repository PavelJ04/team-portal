import { Component, computed, input } from '@angular/core';
import { IonAvatar } from '@ionic/angular';

import { initials } from '../../models/player';

/** Kulatý avatar hráče: profilová fotka, nebo iniciály, pokud fotka chybí. */
@Component({
  selector: 'app-player-avatar',
  templateUrl: 'player-avatar.component.html',
  styleUrls: ['player-avatar.component.scss'],
  imports: [IonAvatar],
})
export class PlayerAvatarComponent {
  readonly name = input('');
  readonly photo = input<string | null | undefined>(null);
  /** Průměr avataru v pixelech. */
  readonly size = input(40);

  readonly initials = computed(() => initials(this.name()));
}
