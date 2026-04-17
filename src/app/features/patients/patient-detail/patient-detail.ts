import { AsyncPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  BehaviorSubject,
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  shareReplay,
  switchMap,
} from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatTabsModule } from '@angular/material/tabs';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HistoryService } from '../../../core/history/history.service';
import { MedicationsService } from '../../../core/medications/medications.service';
import { PatientsService } from '../../../core/patients/patients.service';
import { AuthService } from '../../../core/auth/auth';
import {
  HistoryEvent,
  Medication,
  MedicationSource,
  Patient,
  ReconciliationDecision,
} from '../../../core/models/domain';

@Component({
  selector: 'app-patient-detail',
  imports: [
    AsyncPipe,
    DatePipe,
    RouterLink,
    MatCardModule,
    MatTabsModule,
    MatListModule,
    MatDividerModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
  ],
  templateUrl: './patient-detail.html',
  styleUrl: './patient-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly patients = inject(PatientsService);
  private readonly history = inject(HistoryService);
  private readonly meds = inject(MedicationsService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  private readonly patientId$ = this.route.paramMap.pipe(
    map((p) => Number(p.get('id'))),
    filter((id) => Number.isFinite(id) && id > 0),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly vm$ = combineLatest([this.patientId$, this.refresh$]).pipe(
    switchMap(([id]) =>
      combineLatest([
        this.patients.get(id),
        this.history.byPatientId(id),
        this.meds.byPatientId(id),
      ]).pipe(
        map(([patient, history, medications]) => ({
          patient,
          history: [...history].sort((a, b) => (a.at < b.at ? 1 : -1)),
          medications: [...medications].sort((a, b) => a.name.localeCompare(b.name)),
          reconciliation: groupReconciliationMeds(medications),
          role: this.auth.currentUser()?.role ?? null,
        }))
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly isAddMedicationOpen = signal(false);

  readonly addMedicationForm = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    dose: ['', [Validators.required]],
    route: ['', [Validators.required]],
    frequency: ['', [Validators.required]],
    startDate: ['', [Validators.required]],
  });

  async addMedication(patientId: number) {
    const user = this.auth.currentUser();
    if (!user) return;
    if (user.role !== 'clinician') return;

    if (this.addMedicationForm.invalid) {
      this.addMedicationForm.markAllAsTouched();
      return;
    }

    try {
      const v = this.addMedicationForm.getRawValue();
      const normalizedPatientId = Number(patientId);
      const med = await this.meds.create({
        patientId: normalizedPatientId,
        name: v.name.trim(),
        dose: v.dose.trim(),
        route: v.route.trim(),
        frequency: v.frequency.trim(),
        startDate: v.startDate,
        status: 'active',
      });

      await this.history.create({
        patientId: normalizedPatientId,
        kind: 'med_added',
        at: new Date().toISOString(),
        byUserId: user.id,
        byRole: user.role,
        refId: med.id,
        summary: `Medication added: ${med.name} ${med.dose} ${med.route} (${med.frequency}).`,
      });

      this.snackBar.open('Medication added.', 'Dismiss', { duration: 3000 });
      this.addMedicationForm.reset({
        name: '',
        dose: '',
        route: '',
        frequency: '',
        startDate: '',
      });
      this.isAddMedicationOpen.set(false);
      this.refresh$.next();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to add medication';
      this.snackBar.open(message, 'Dismiss', { duration: 4000 });
    }
  }

  async discontinueMedication(patientId: number, medication: Medication) {
    const user = this.auth.currentUser();
    if (!user) return;
    if (user.role !== 'clinician') return;
    if (medication.status !== 'active') return;

    try {
      const normalizedPatientId = Number(patientId);
      const now = new Date();
      const patch = {
        status: 'discontinued' as const,
        endDate: now.toISOString().slice(0, 10),
        discontinuedAt: now.toISOString(),
        discontinuedByUserId: user.id,
        discontinueReason: 'Discontinued by clinician',
      };

      const updated = await this.meds.discontinue(medication.id, patch);

      await this.history.create({
        patientId: normalizedPatientId,
        kind: 'med_discontinued',
        at: patch.discontinuedAt,
        byUserId: user.id,
        byRole: user.role,
        refId: updated.id,
        summary: `Medication discontinued: ${updated.name} ${updated.dose} ${updated.route} (${updated.frequency}).`,
      });

      this.snackBar.open('Medication discontinued.', 'Dismiss', { duration: 3000 });
      this.refresh$.next();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to discontinue medication';
      this.snackBar.open(message, 'Dismiss', { duration: 4000 });
    }
  }

  async reconcileMedication(patientId: number, medication: Medication, decision: 'accepted' | 'rejected') {
    const user = this.auth.currentUser();
    if (!user) return;
    if (user.role !== 'clinician') return;
    const currentDecision = medication.reconciliationDecision ?? 'pending';
    if (currentDecision !== 'pending') return;

    try {
      const normalizedPatientId = Number(patientId);
      const now = new Date().toISOString();
      await this.meds.reconcile(medication.id, {
        reconciliationDecision: decision,
        reconciledAt: now,
        reconciledByUserId: user.id,
      });

      this.snackBar.open(
        decision === 'accepted' ? 'Medication accepted.' : 'Medication rejected.',
        'Dismiss',
        { duration: 3000 }
      );
      this.refresh$.next();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to update reconciliation status';
      this.snackBar.open(message, 'Dismiss', { duration: 4000 });
    }
  }
}

type ReconcileRow = Medication & {
  source: MedicationSource;
  reconciliationDecision: ReconciliationDecision;
};

function groupReconciliationMeds(all: Medication[]) {
  const reconcile = all
    .filter((m) => m.status === 'active')
    .map((m) => ({
      ...m,
      source: (m.source ?? 'clinic') as MedicationSource,
      reconciliationDecision: (m.reconciliationDecision ?? 'pending') as ReconciliationDecision,
    }));

  const bySource = (source: MedicationSource) =>
    reconcile
      .filter((m) => m.source === source)
      .sort((a, b) => a.name.localeCompare(b.name));

  return {
    home: bySource('home'),
    clinic: bySource('clinic'),
    pharmacy: bySource('pharmacy'),
  };
}
