import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Štít týmu v horní liště. Klepnutím se uživatel vrátí na Přehled (domovskou záložku). */
@Component({
  selector: 'app-team-badge',
  template: `
    <a routerLink="/tabs/overview" aria-label="Přejít na přehled">
      <img src="assets/logo/logo-shield.webp" alt="" width="160" height="200" />
    </a>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      padding-inline-start: 12px;
    }

    a {
      display: block;
      border-radius: 8px;
      transition: transform 0.15s var(--tp-ease);
    }

    a:active {
      transform: scale(0.9);
    }

    img {
      display: block;
      width: auto;
      height: 42px;
    }
  `,
  imports: [RouterLink],
})
export class TeamBadgeComponent {}
