import { Component, computed, inject } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { PlayerAvatarComponent } from '../components/player-avatar/player-avatar.component';
import { TeamBadgeComponent } from '../components/team-badge/team-badge.component';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';
import type { Player } from '../models/player';
import { ROLE_LABELS } from '../models/player';
import { EventService } from '../services/event.service';
import { PlayerService } from '../services/player.service';

interface TeamMember {
  player: Player;
  /** Počet proběhlých akcí, na které hráč potvrdil účast. */
  attended: number;
}

@Component({
  selector: 'app-team',
  templateUrl: 'team.page.html',
  styleUrls: ['team.page.scss'],
  imports: [
    TeamBadgeComponent,
    ThemeToggleComponent,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonTitle,
    IonToolbar,
    PlayerAvatarComponent,
  ],
})
export class TeamPage {
  readonly playerService = inject(PlayerService);
  private readonly eventService = inject(EventService);

  readonly roleLabels = ROLE_LABELS;
  readonly pastCount = computed(() => this.eventService.past().length);

  readonly members = computed<TeamMember[]>(() => {
    const past = this.eventService.past();

    return this.playerService.players().map((player) => ({
      player,
      attended: past.filter((event) => event.responses[player.uid]?.status === 'yes').length,
    }));
  });
}
