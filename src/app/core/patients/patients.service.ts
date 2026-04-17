import { Injectable, inject } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { ApiClient } from '../api/api';
import { Patient } from '../models/domain';

@Injectable({ providedIn: 'root' })
export class PatientsService {
  private readonly api = inject(ApiClient);

  list() {
    return this.api.get<Patient[]>('/patients').pipe(map((patients) => patients.map(normalizePatient)));
  }

  get(id: number) {
    return this.api.get<Patient>(`/patients/${id}`).pipe(map(normalizePatient));
  }

  async byId(id: number): Promise<Patient> {
    return await firstValueFrom(this.get(id));
  }
}

function normalizePatient(p: Patient): Patient {
  const anyP = p as any;
  return {
    ...p,
    id: Number(anyP.id),
  };
}

