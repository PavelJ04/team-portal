import { Component, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addCircleOutline, closeCircleOutline } from 'ionicons/icons';
import {
  MAX_POLL_OPTIONS,
  MIN_POLL_OPTIONS,
  PostInput,
  PostType,
  cleanOptions,
} from '../models/post';
import { NotifyService } from '../services/notify.service';
import { PlayerService } from '../services/player.service';
import { PostService } from '../services/post.service';

/** Formulář trenéra pro nové oznámení nebo anketu na nástěnce. */
@Component({
  selector: 'app-post-form',
  templateUrl: 'post-form.page.html',
  styleUrls: ['post-form.page.scss'],
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
})
export class PostFormPage {
  readonly playerService = inject(PlayerService);
  private readonly postService = inject(PostService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);

  readonly maxOptions = MAX_POLL_OPTIONS;
  readonly minOptions = MIN_POLL_OPTIONS;
  readonly type = signal<PostType>('announcement');
  readonly options = signal<string[]>(['', '']);
  readonly busy = signal(false);
  readonly errorMessage = signal('');

  title = '';
  text = '';

  constructor() {
    addIcons({ addCircleOutline, closeCircleOutline });
  }

  onTypeChange(event: CustomEvent): void {
    const detail = event.detail as { value?: unknown };
    this.type.set(detail.value === 'poll' ? 'poll' : 'announcement');
    this.errorMessage.set('');
  }

  updateOption(index: number, value: string | number | null | undefined): void {
    this.options.update((items) =>
      items.map((item, itemIndex) => (itemIndex === index ? String(value ?? '') : item)),
    );
  }

  addOption(): void {
    if (this.options().length < MAX_POLL_OPTIONS) {
      this.options.update((items) => [...items, '']);
    }
  }

  removeOption(index: number): void {
    if (this.options().length > MIN_POLL_OPTIONS) {
      this.options.update((items) => items.filter((_, itemIndex) => itemIndex !== index));
    }
  }

  async submit(form: NgForm): Promise<void> {
    const title = this.title.trim();
    const text = this.text.trim();
    const options = cleanOptions(this.options());

    if (form.invalid || !title) {
      this.errorMessage.set('Vyplňte nadpis.');
      return;
    }

    if (this.type() === 'announcement' && !text) {
      this.errorMessage.set('Napište text oznámení.');
      return;
    }

    if (this.type() === 'poll' && options.length < MIN_POLL_OPTIONS) {
      this.errorMessage.set('Anketa potřebuje alespoň dvě různé možnosti.');
      return;
    }

    if (this.busy()) {
      return;
    }

    const input: PostInput = { type: this.type(), title, text, options };
    this.errorMessage.set('');
    this.busy.set(true);

    try {
      const { saved } = this.postService.create(input);
      saved.catch((error: unknown) => {
        console.error(error);
        void this.notify.error(
          'Příspěvek se nepodařilo uložit. Přidávat příspěvky smí jen trenér.',
        );
      });

      await this.notify.success('Příspěvek byl přidán na nástěnku.');
      await this.router.navigateByUrl('/tabs/overview', { replaceUrl: true });
    } finally {
      this.busy.set(false);
    }
  }
}
