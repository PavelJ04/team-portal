import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertController,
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
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, checkmarkCircle, trashOutline } from 'ionicons/icons';
import { formatAmount } from '../models/payment';
import {
  POST_TYPE_LABELS,
  Post,
  PollResult,
  myVote,
  pollResults,
  totalVotes,
} from '../models/post';
import { STATUS_LABELS, formatEventDate } from '../models/team-event';
import { EventService } from '../services/event.service';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { NotifyService } from '../services/notify.service';
import { PaymentService } from '../services/payment.service';
import { PlayerService } from '../services/player.service';
import { PostService } from '../services/post.service';
import { TeamBadgeComponent } from '../components/team-badge/team-badge.component';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';

/** Úvodní přehled ve stylu KIS: nejbližší akce, platby, nevyřízené odpovědi a nástěnka týmu. */
@Component({
  selector: 'app-overview',
  templateUrl: 'overview.page.html',
  styleUrls: ['overview.page.scss'],
  imports: [
    TeamBadgeComponent,
    ThemeToggleComponent,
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
    IonSpinner,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
})
export class OverviewPage {
  readonly playerService = inject(PlayerService);
  readonly postService = inject(PostService);
  private readonly eventService = inject(EventService);
  private readonly paymentService = inject(PaymentService);
  private readonly auth = inject(FirebaseAuthService);
  private readonly notify = inject(NotifyService);
  private readonly alertController = inject(AlertController);

  readonly typeLabels = POST_TYPE_LABELS;
  readonly statusLabels = STATUS_LABELS;
  readonly formatDate = formatEventDate;
  readonly formatAmount = formatAmount;

  readonly firstName = computed(() => this.playerService.me()?.name.split(' ')[0] ?? '');

  readonly nextEvent = computed(() => this.eventService.upcoming().at(0) ?? null);

  readonly nextEventStatus = computed(() => {
    const event = this.nextEvent();
    const uid = this.auth.userId();
    return event === null || uid === null ? null : (event.responses[uid]?.status ?? null);
  });

  /** Počet nadcházejících akcí, na které uživatel ještě neodpověděl. */
  readonly unanswered = computed(() => {
    const uid = this.auth.userId();
    return uid === null
      ? 0
      : this.eventService.upcoming().filter((event) => !(uid in event.responses)).length;
  });

  readonly myDebt = this.paymentService.myDebt;
  readonly myUnpaidCount = computed(
    () => this.paymentService.mine().filter((item) => item.status !== 'paid').length,
  );

  /** Pro trenéra: kolik plateb hráčů zatím nebylo uhrazeno. */
  readonly openPayments = computed(() =>
    this.paymentService
      .payments()
      .reduce(
        (sum, payment) =>
          sum + this.paymentService.payers().length - this.paymentService.paidCount(payment),
        0,
      ),
  );

  constructor() {
    addIcons({ add, checkmarkCircle, trashOutline });
  }

  results(post: Post): PollResult[] {
    return pollResults(post);
  }

  votes(post: Post): number {
    return totalVotes(post);
  }

  myVote(post: Post): number | null {
    return myVote(post, this.auth.userId());
  }

  vote(post: Post, index: number): void {
    if (this.myVote(post) === index) {
      return;
    }

    this.postService.vote(post.id, index).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Hlas se nepodařilo uložit.');
    });
  }

  async confirmRemove(post: Post): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Smazat příspěvek?',
      message: `Příspěvek „${post.title}“ zmizí z nástěnky všem členům týmu.`,
      buttons: [
        { text: 'Zrušit', role: 'cancel' },
        {
          text: 'Smazat',
          role: 'destructive',
          handler: () => {
            this.postService.remove(post.id).catch((error: unknown) => {
              console.error(error);
              void this.notify.error('Příspěvek se nepodařilo smazat.');
            });
          },
        },
      ],
    });

    await alert.present();
  }
}
