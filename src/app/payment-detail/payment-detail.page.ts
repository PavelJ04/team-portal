import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { toDataURL } from 'qrcode';
import { PlayerAvatarComponent } from '../components/player-avatar/player-avatar.component';
import {
  PAYMENT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
  PaymentStatus,
  buildSpayd,
  formatAmount,
  formatDueDate,
  formatIban,
  paymentStatus,
} from '../models/payment';
import { Player } from '../models/player';
import { localDateIso } from '../models/team-event';
import { NotifyService } from '../services/notify.service';
import { PaymentService } from '../services/payment.service';
import { PlayerService } from '../services/player.service';

@Component({
  selector: 'app-payment-detail',
  templateUrl: 'payment-detail.page.html',
  styleUrls: ['payment-detail.page.scss'],
  imports: [
    IonBackButton,
    IonBadge,
    IonButton,
    IonButtons,
    IonCheckbox,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonSpinner,
    IonTitle,
    IonToolbar,
    PlayerAvatarComponent,
  ],
})
export class PaymentDetailPage {
  readonly paymentService = inject(PaymentService);
  readonly playerService = inject(PlayerService);
  private readonly notify = inject(NotifyService);
  private readonly alertController = inject(AlertController);
  private readonly router = inject(Router);
  private readonly paymentId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly statusLabels = PAYMENT_STATUS_LABELS;
  readonly statusColors = PAYMENT_STATUS_COLORS;
  readonly formatAmount = formatAmount;
  readonly formatDueDate = formatDueDate;
  readonly formatIban = formatIban;

  /** QR kód pro bankovní aplikaci jako obrázek (data URL). */
  readonly qrCode = signal<string | null>(null);
  readonly qrError = signal(false);

  readonly payment = computed(
    () => this.paymentService.payments().find((item) => item.id === this.paymentId) ?? null,
  );

  readonly myStatus = computed<PaymentStatus | null>(() => {
    const payment = this.payment();
    const me = this.playerService.me();
    return payment === null || me === null
      ? null
      : paymentStatus(payment, me.uid, localDateIso(new Date()));
  });

  /** Zpráva pro příjemce, aby trenér poznal, kdo platil. */
  readonly message = computed(() => {
    const payment = this.payment();
    const name = this.playerService.me()?.name ?? '';
    return payment === null ? '' : `${payment.title} ${name}`.trim();
  });

  constructor() {
    effect(() => {
      const payment = this.payment();
      const status = this.myStatus();
      const message = this.message();

      if (
        payment === null ||
        status === null ||
        status === 'paid' ||
        this.playerService.isCoach()
      ) {
        this.qrCode.set(null);
        return;
      }

      void this.renderQr(buildSpayd(payment, message));
    });
  }

  isPaid(player: Player): boolean {
    const payment = this.payment();
    return payment !== null && player.uid in payment.paid;
  }

  togglePaid(player: Player, event: CustomEvent): void {
    const detail = event.detail as { checked?: unknown };
    this.paymentService
      .setPaid(this.paymentId, player, detail.checked === true)
      .catch((error: unknown) => {
        console.error(error);
        void this.notify.error('Změnu se nepodařilo uložit.');
      });
  }

  async confirmRemove(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Smazat platbu?',
      message: 'Platba zmizí všem hráčům včetně záznamů o zaplacení.',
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
    this.paymentService.remove(this.paymentId).catch((error: unknown) => {
      console.error(error);
      void this.notify.error('Platbu se nepodařilo smazat.');
    });

    await this.notify.success('Platba byla smazána.');
    await this.router.navigateByUrl('/tabs/payments', { replaceUrl: true });
  }

  private async renderQr(text: string): Promise<void> {
    try {
      this.qrError.set(false);
      this.qrCode.set(await toDataURL(text, { width: 260, margin: 1, errorCorrectionLevel: 'M' }));
    } catch (error) {
      console.error(error);
      this.qrCode.set(null);
      this.qrError.set(true);
    }
  }
}
