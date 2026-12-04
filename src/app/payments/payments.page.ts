import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBadge,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import {
  PAYMENT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
  formatAmount,
  formatDueDate,
} from '../models/payment';
import { PaymentService } from '../services/payment.service';
import { PlayerService } from '../services/player.service';
import { TeamBadgeComponent } from '../components/team-badge/team-badge.component';
import { ThemeToggleComponent } from '../components/theme-toggle/theme-toggle.component';

/** Seznam plateb: hráč vidí své platby a jejich stav, trenér přehled, kolik hráčů zaplatilo. */
@Component({
  selector: 'app-payments',
  templateUrl: 'payments.page.html',
  styleUrls: ['payments.page.scss'],
  imports: [
    TeamBadgeComponent,
    ThemeToggleComponent,
    IonBadge,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
})
export class PaymentsPage {
  readonly paymentService = inject(PaymentService);
  readonly playerService = inject(PlayerService);

  readonly statusLabels = PAYMENT_STATUS_LABELS;
  readonly statusColors = PAYMENT_STATUS_COLORS;
  readonly formatAmount = formatAmount;
  readonly formatDueDate = formatDueDate;

  constructor() {
    addIcons({ add });
  }
}
