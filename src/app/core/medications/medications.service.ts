import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { ApiClient } from '../api/api';
import { Medication } from '../models/domain';

export type CreateMedicationInput = Omit<Medication, 'id'>;
export type ReconcileDecision = 'accepted' | 'rejected';

@Injectable({ providedIn: 'root' })
export class MedicationsService {
  private readonly api = inject(ApiClient);

  byPatientId(patientId: number) {
    // json-server data can have mixed types (patientId as "101" or 101).
    // For the demo, fetch and filter client-side to keep UI consistent.
    return this.api.get<Medication[]>('/medications').pipe(
      map((all) =>
        all
          .filter((m) => Number((m as any).patientId) === patientId)
          .map((m) => ({ ...m, patientId: Number((m as any).patientId) } as Medication))
      )
    );
  }

  async create(input: CreateMedicationInput): Promise<Medication> {
    return await firstValueFrom(this.api.post<Medication>('/medications', input));
  }

  async discontinue(
    id: number,
    patch: Pick<Medication, 'status' | 'endDate' | 'discontinuedAt' | 'discontinuedByUserId' | 'discontinueReason'>
  ): Promise<Medication> {
    return await firstValueFrom(this.api.patch<Medication>(`/medications/${id}`, patch));
  }

  async reconcile(
    id: number,
    patch: Pick<Medication, 'reconciliationDecision' | 'reconciledAt' | 'reconciledByUserId'>
  ): Promise<Medication> {
    return await firstValueFrom(this.api.patch<Medication>(`/medications/${id}`, patch));
  }
}

