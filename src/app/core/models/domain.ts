export type SessionType = 'chairside' | 'homeside';
export type SessionStatus = 'initiated' | 'completed' | 'cancelled';
export type MedicationStatus = 'active' | 'discontinued';
export type HistoryKind = 'session_initiated' | 'med_added' | 'med_discontinued';
export type MedicationSource = 'home' | 'clinic' | 'pharmacy';
export type ReconciliationDecision = 'pending' | 'accepted' | 'rejected';

export type Patient = {
  id: number;
  mrn: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender?: 'male' | 'female' | 'other';
  phone?: string;
  modalityEligible: { chairside: boolean; homeside: boolean };
  dialysisNotes?: string;
  createdAt: string;
};

export type Session = {
  id: number;
  patientId: number;
  type: SessionType;
  initiatedByUserId: number;
  initiatedByRole: 'clinician' | 'nurse';
  initiatedAt: string;
  status: SessionStatus;
  notes?: string;
};

export type Medication = {
  id: number;
  patientId: number;
  name: string;
  dose: string;
  route: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  status: MedicationStatus;
  discontinuedByUserId?: number;
  discontinuedAt?: string;
  discontinueReason?: string;

  source?: MedicationSource;
  reconciliationDecision?: ReconciliationDecision;
  reconciledByUserId?: number;
  reconciledAt?: string;
};

export type HistoryEvent = {
  id: number;
  patientId: number;
  kind: HistoryKind;
  at: string;
  byUserId: number;
  byRole: 'clinician' | 'nurse';
  refId: number;
  summary: string;
};

