import { ApiError, apiRequest } from './api';

export type ACType =
  | 'split'
  | 'inverter'
  | 'window'
  | 'cassette'
  | 'ductable'
  | 'vrf'
  | 'other';

export interface AcUnitCustomerRef {
  _id: string;
  fullName: string;
  phone: string;
  phoneDisplay?: string;
}

export interface AcUnitRecord {
  _id: string;
  customer: AcUnitCustomerRef | string;
  brand: string;
  modelName: string;
  acType: ACType;
  btuCapacity: number;
  priceCapacity: number; // minor units (paisa of Rs.)
  serialNumber?: string;
  installationLocation?: string;
  notes?: string;
  isArchived: boolean;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AcUnitPayload {
  customerId: string;
  brand: string;
  modelName: string;
  acType: ACType;
  btuCapacity: number;
  priceCapacityRs?: number;
  serialNumber?: string;
  installationLocation?: string;
  notes?: string;
}

export interface AcUnitListResponse {
  items: AcUnitRecord[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export type DeleteAcUnitResult =
  | { action: 'deleted' | 'archived'; message: string }
  | {
      action: 'conflict';
      message: string;
      linkedServicesCount: number;
    };

export const AC_TYPE_LABELS: Record<ACType, string> = {
  split: 'Split',
  inverter: 'Inverter',
  window: 'Window',
  cassette: 'Cassette',
  ductable: 'Ductable',
  vrf: 'VRF',
  other: 'Other',
};

export function listAcUnits(params: {
  q?: string;
  customerId?: string;
  includeArchived?: boolean;
  page?: number;
  limit?: number;
}): Promise<AcUnitListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set('q', params.q.trim());
  if (params.customerId?.trim()) search.set('customerId', params.customerId.trim());
  if (params.includeArchived) search.set('includeArchived', 'true');
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  return apiRequest<AcUnitListResponse>(`/api/ac-units?${search.toString()}`);
}

export function createAcUnit(
  payload: AcUnitPayload,
): Promise<{ acUnit: AcUnitRecord }> {
  return apiRequest<{ acUnit: AcUnitRecord }>('/api/ac-units', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAcUnit(
  id: string,
  payload: AcUnitPayload,
): Promise<{ acUnit: AcUnitRecord }> {
  return apiRequest<{ acUnit: AcUnitRecord }>(`/api/ac-units/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteOrArchiveAcUnit(
  id: string,
  archive = false,
): Promise<DeleteAcUnitResult> {
  const suffix = archive ? '?archive=true' : '';
  const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL?.toString().trim() ||
    'http://localhost:5000';

  const response = await fetch(`${API_BASE_URL}/api/ac-units/${id}${suffix}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  const data = (await response.json().catch(() => ({}))) as {
    action?: 'deleted' | 'archived';
    message?: string;
    error?: string;
    canArchive?: boolean;
    linkedServicesCount?: number;
  };

  if (response.status === 409 && data.canArchive) {
    return {
      action: 'conflict',
      message:
        data.error ||
        'This AC unit has linked service history and cannot be permanently deleted.',
      linkedServicesCount: data.linkedServicesCount ?? 0,
    };
  }

  if (!response.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return {
    action: data.action ?? (archive ? 'archived' : 'deleted'),
    message: data.message ?? 'Done.',
  };
}

export function restoreAcUnit(
  id: string,
): Promise<{ acUnit: AcUnitRecord }> {
  return apiRequest<{ acUnit: AcUnitRecord }>(`/api/ac-units/${id}/restore`, {
    method: 'POST',
  });
}
