import { Component, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { PaymentInput } from '../models/payment';
import { toIban } from '../models/payment';
import { localDateIso } from '../models/team-event';
import { NotifyService } from '../services/notify.service';
import { PaymentService } from '../services/payment.service';
import { PlayerService } from '../services/player.service';

/** Formulář trenéra pro vypsání platby všem hráčům. */
@Component({
  selector: 'app-payment-form',
  templateUrl: 'payment-form.page.html',
  styleUrls: ['payment-form.page.scss'],
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
})
export class PaymentFormPage {
  readonly playerService = inject(PlayerService);
  private readonly paymentService = inject(PaymentService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);

  readonly busy = signal(false);
  readonly errorMessage = signal('');

  title = '';
  amount: number | string | null = null;
  dueDate = localDateIso(this.inTwoWeeks());
  account = '';
  variableSymbol = '';
  note = '';

  async submit(form: NgForm): Promise<void> {
    const title = this.title.trim();
    const amount = Number(this.amount);
    const iban = toIban(this.account);
    const variableSymbol = this.variableSymbol.trim();

    if (form.invalid || !title || !this.dueDate) {
      this.errorMessage.set('Vyplňte název, částku a datum splatnosti.');
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      this.errorMessage.set('Zadejte částku v Kč větší než nula.');
      return;
    }

    if (iban === null) {
      this.errorMessage.set('Číslo účtu není platné. Zadejte ho ve tvaru 123456789/0800 nebo jako IBAN.');
      return;
    }

    if (variableSymbol && !/^\d{1,10}$/.test(variableSymbol)) {
      this.errorMessage.set('Variabilní symbol může obsahovat jen číslice (nejvýše 10).');
      return;
    }

    if (this.busy()) {
      return;
    }

    const input: PaymentInput = {
      title,
      amount: Math.round(amount * 100) / 100,
      dueDate: this.dueDate,
      iban,
      variableSymbol,
      note: this.note.trim(),
    };

    this.errorMessage.set('');
    this.busy.set(true);

    try {
      const { id, saved } = this.paymentService.create(input);
      saved.catch((error: unknown) => {
        console.error(error);
        void this.notify.error('Platbu se nepodařilo uložit. Vypisovat platby smí jen trenér.');
      });

      await this.notify.success('Platba byla vypsána všem hráčům.');
      await this.router.navigateByUrl(`/tabs/payments/${id}`, { replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }

  private inTwoWeeks(): Date {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return date;
  }
}
