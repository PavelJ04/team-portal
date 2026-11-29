import { ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { FirebaseError } from 'firebase/app';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { environment } from '../../../environments/environment';
import { FirebaseAuthService } from '../../services/firebase-auth.service';
import { PlayerService } from '../../services/player.service';
import { SettingsService } from '../../services/settings.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.component.html',
  styleUrls: ['login.component.scss'],
  imports: [
    FormsModule,
    IonButton,
    IonCheckbox,
    IonContent,
    IonHeader,
    IonInput,
    IonTitle,
    IonToolbar,
  ],
  // Komponenta se zobrazuje místo směrovače, proto se má chovat jako celá stránka.
  host: { class: 'ion-page' },
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(FirebaseAuthService);
  private readonly playerService = inject(PlayerService);
  private readonly settings = inject(SettingsService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly registering = signal(false);
  /** Upozornění, že v environment.ts zůstala ukázková konfigurace Firebase. */
  readonly configMissing = environment.firebase.apiKey.startsWith('VLASTNI');

  email = '';
  password = '';
  name = '';
  coach = false;

  async ngOnInit(): Promise<void> {
    await this.settings.initialize();
    if (!this.email) {
      this.email = this.settings.lastEmail();
      // Vlastnost není signal, proto o překreslení formuláře požádáme ručně.
      this.changeDetector.markForCheck();
    }
  }

  toggleMode(): void {
    this.registering.update((value) => !value);
    this.errorMessage.set('');
    this.password = '';
  }

  async submit(form: NgForm): Promise<void> {
    const email = this.email.trim();
    const name = this.name.trim();
    if (form.invalid || !email || (this.registering() && !name)) {
      return;
    }

    if (this.busy()) {
      return;
    }

    this.errorMessage.set('');
    this.busy.set(true);

    try {
      if (this.registering()) {
        const uid = await this.auth.register(email, this.password);
        await this.playerService.createProfile(
          uid,
          email,
          { name, number: null, position: '' },
          this.coach ? 'coach' : 'player',
        );
      } else {
        await this.auth.login(email, this.password);
      }

      await this.settings.setLastEmail(email);
      this.password = '';
    } catch (error) {
      console.error(error);
      this.errorMessage.set(this.messageFor(error));
    } finally {
      this.busy.set(false);
    }
  }

  private messageFor(error: unknown): string {
    const code = error instanceof FirebaseError ? error.code : '';

    switch (code) {
      case 'auth/invalid-email':
        return 'Zadejte platnou e-mailovou adresu.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Zkontrolujte e-mail a heslo.';
      case 'auth/email-already-in-use':
        return 'Účet se nepodařilo vytvořit. Pokud ho už máte, přihlaste se.';
      case 'auth/weak-password':
      case 'auth/password-does-not-meet-requirements':
        return 'Zvolte silnější heslo (alespoň 6 znaků).';
      case 'auth/network-request-failed':
        return 'Zkontrolujte připojení k internetu a zkuste to znovu.';
      case 'auth/operation-not-allowed':
        return 'Ve Firebase Console není zapnuté přihlášení e-mailem a heslem.';
      case 'permission-denied':
        return 'Účet vznikl, ale profil se nepodařilo uložit. Zkontrolujte pravidla Firestore.';
      default:
        return 'Akci se nepodařilo dokončit.';
    }
  }
}
