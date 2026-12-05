import { Component, input, output } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline, closeCircleOutline, helpCircleOutline } from 'ionicons/icons';

import type { AttendanceStatus } from '../../models/team-event';
import { STATUS_LABELS } from '../../models/team-event';

interface AttendanceOption {
  value: AttendanceStatus;
  label: string;
  color: string;
  icon: string;
}

/** Trojice tlačítek Přijdu / Možná / Nepřijdu. Aktuální odpověď je vyplněná barvou. */
@Component({
  selector: 'app-attendance-buttons',
  templateUrl: 'attendance-buttons.component.html',
  styleUrls: ['attendance-buttons.component.scss'],
  imports: [IonButton, IonIcon],
})
export class AttendanceButtonsComponent {
  readonly status = input<AttendanceStatus | null>(null);
  readonly disabled = input(false);
  readonly changed = output<AttendanceStatus>();

  readonly options: AttendanceOption[] = [
    { value: 'yes', label: STATUS_LABELS.yes, color: 'success', icon: 'checkmark-circle-outline' },
    { value: 'maybe', label: STATUS_LABELS.maybe, color: 'warning', icon: 'help-circle-outline' },
    { value: 'no', label: STATUS_LABELS.no, color: 'danger', icon: 'close-circle-outline' },
  ];

  constructor() {
    addIcons({ checkmarkCircleOutline, closeCircleOutline, helpCircleOutline });
  }

  select(value: AttendanceStatus): void {
    if (value !== this.status()) {
      this.changed.emit(value);
    }
  }
}
