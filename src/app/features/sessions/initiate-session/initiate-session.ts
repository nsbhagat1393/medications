import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth';
import { HistoryService } from '../../../core/history/history.service';
import { PatientsService } from '../../../core/patients/patients.service';
import { SessionsService } from '../../../core/sessions/sessions.service';
import { Patient, SessionType } from '../../../core/models/domain';

@Component({
  selector: 'app-initiate-session',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './initiate-session.html',
  styleUrl: './initiate-session.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InitiateSession {
  readonly type = input.required<SessionType>();

  private readonly fb = inject(FormBuilder);
  private readonly patientsService = inject(PatientsService);
  private readonly sessionsService = inject(SessionsService);
  private readonly historyService = inject(HistoryService);
  private readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);

  readonly isSubmitting = signal(false);

  readonly patients$ = this.patientsService.list();

  readonly title = computed(() =>
    this.type() === 'chairside' ? 'Chairside session' : 'Homeside session'
  );

  readonly form = this.fb.nonNullable.group({
    patientId: [0, [Validators.required, Validators.min(1)]],
    notes: [''],
  });

  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const user = this.auth.currentUser();
    if (!user) {
      this.snackBar.open('Please sign in again.', 'Dismiss', { duration: 4000 });
      return;
    }

    this.isSubmitting.set(true);
    try {
      const { patientId, notes } = this.form.getRawValue();

      const patients = await firstValueFrom(this.patients$);
      const p = patients.find((x) => x.id === patientId);
      const patientName = p ? `${p.firstName} ${p.lastName}` : `Patient #${patientId}`;

      const initiatedAt = new Date().toISOString();
      const session = await this.sessionsService.create({
        patientId,
        type: this.type(),
        initiatedByUserId: user.id,
        initiatedByRole: user.role,
        initiatedAt,
        status: 'initiated',
        notes: notes.trim() ? notes.trim() : undefined,
      });

      await this.historyService.create({
        patientId,
        kind: 'session_initiated',
        at: initiatedAt,
        byUserId: user.id,
        byRole: user.role,
        refId: session.id,
        summary: `${this.type() === 'chairside' ? 'Chairside' : 'Homeside'} session initiated by ${user.name} for ${patientName}.`,
      });

      this.snackBar.open('Session initiated.', 'Dismiss', { duration: 3000 });
      this.form.reset({ patientId: 0, notes: '' });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to initiate session';
      this.snackBar.open(message, 'Dismiss', { duration: 4000 });
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
