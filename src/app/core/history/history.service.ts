import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '../api/api';
import { HistoryEvent } from '../models/domain';

export type CreateHistoryEventInput = Omit<HistoryEvent, 'id'>;

@Injectable({ providedIn: 'root' })
export class HistoryService {
  private readonly api = inject(ApiClient);

  byPatientId(patientId: number) {
    return this.api.get<HistoryEvent[]>(`/historyEvents?patientId=${patientId}`);
  }

  async create(input: CreateHistoryEventInput): Promise<HistoryEvent> {
    return await firstValueFrom(this.api.post<HistoryEvent>('/historyEvents', input));
  }
}

