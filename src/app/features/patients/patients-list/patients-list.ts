import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { combineLatest, map, shareReplay } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { PatientsService } from '../../../core/patients/patients.service';
import { SessionsService } from '../../../core/sessions/sessions.service';
import { Patient, Session } from '../../../core/models/domain';

@Component({
  selector: 'app-patients-list',
  imports: [AsyncPipe, DatePipe, RouterLink, MatCardModule, MatTableModule],
  templateUrl: './patients-list.html',
  styleUrl: './patients-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientsList {
  private readonly patientsService = inject(PatientsService);
  private readonly sessionsService = inject(SessionsService);

  readonly displayedColumns = ['mrn', 'name', 'dob', 'phone', 'chairside', 'homeside'];

  private readonly patients$ = this.patientsService.list().pipe(shareReplay({ bufferSize: 1, refCount: true }));
  private readonly sessions$ = this.sessionsService.list().pipe(shareReplay({ bufferSize: 1, refCount: true }));

  readonly rows$ = combineLatest([this.patients$, this.sessions$]).pipe(
    map(([patients, sessions]) => toPatientRows(patients, sessions))
  );
}

type PatientRow = Patient & {
  fullName: string;
  chairsideInitiated: boolean;
  homesideInitiated: boolean;
};

function toPatientRows(patients: Patient[], sessions: Session[]): PatientRow[] {
  const byPatient = new Map<number, Session[]>();
  for (const s of sessions) {
    const list = byPatient.get(s.patientId) ?? [];
    list.push(s);
    byPatient.set(s.patientId, list);
  }

  return patients.map((p) => {
    const s = byPatient.get(p.id) ?? [];
    const chairsideInitiated = s.some((x) => x.type === 'chairside' && x.status === 'initiated');
    const homesideInitiated = s.some((x) => x.type === 'homeside' && x.status === 'initiated');
    return {
      ...p,
      fullName: `${p.firstName} ${p.lastName}`,
      chairsideInitiated,
      homesideInitiated,
    };
  });
}
