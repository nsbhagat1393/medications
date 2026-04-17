import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '../api/api';
import { Session } from '../models/domain';

export type CreateSessionInput = Omit<Session, 'id'>;

@Injectable({ providedIn: 'root' })
export class SessionsService {
  private readonly api = inject(ApiClient);

  list() {
    return this.api.get<Session[]>('/sessions');
  }

  byPatientId(patientId: number) {
    return this.api.get<Session[]>(`/sessions?patientId=${patientId}`);
  }

  async create(input: CreateSessionInput): Promise<Session> {
    return await firstValueFrom(this.api.post<Session>('/sessions', input));
  }
}

