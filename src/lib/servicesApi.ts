import { apiRequest } from './api';

export type ServiceType =
  | 'general_service'
  | 'deep_cleaning'
  | 'gas_refill'
  | 'repair'
  | 'installation'
  | 'other'
  | 'routine_service'
  | 'uninstallation'
  | 'inspection';

export type ServiceStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface ServiceCustomerRef {
  _id: string;
  fullName: string;
  phone: string;
  phoneDisplay?: string;
}

export interface ServiceAcUnitRef {
  _id: string;
  brand: string;
  modelName: string;
  acType: string;
  serialNumber?: string;
}

export interface ServiceRecordItem {
  _id: string;
  customer: ServiceCustomerRef | string;
  customerACUnit: ServiceAcUnitRef | string;
  serviceDate: string;
  nextServiceDate: string;
  serviceType: ServiceType;
  problemDescription?: string;
  workPerformed: string;
  partsCharge: number;
  labourCharge: number;
  discount: number;
  total: number;
  notes?: string;
  status: ServiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ServicePayload {
  customerId: string;
  customerACUnitId: string;
  serviceDate: string;
  nextServiceDate?: string;
  serviceType: ServiceType;
  problemDescription?: string;
  workPerformed: string;
  partsChargeRs: number;
  labourChargeRs: number;
  discountRs: number;
  notes?: string;
  status: ServiceStatus;
}

export interface ServiceListResponse {
  items: ServiceRecordItem[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export const SERVICE_TYPE_OPTIONS: Array<{ value: ServiceType; label: string }> = [
  { value: 'general_service', label: 'General Service' },
  { value: 'deep_cleaning', label: 'Deep Cleaning' },
  { value: 'gas_refill', label: 'Gas Refill' },
  { value: 'repair', label: 'Repair' },
  { value: 'installation', label: 'Installation' },
  { value: 'other', label: 'Other' },
];

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  general_service: 'General Service',
  deep_cleaning: 'Deep Cleaning',
  gas_refill: 'Gas Refill',
  repair: 'Repair',
  installation: 'Installation',
  other: 'Other',
  routine_service: 'General Service',
  uninstallation: 'Uninstallation',
  inspection: 'Inspection',
};

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function suggestNextServiceDate(
  serviceDate: string,
): Promise<{ serviceDate: string; nextServiceDate: string }> {
  const search = new URLSearchParams({ serviceDate });
  return apiRequest<{ serviceDate: string; nextServiceDate: string }>(
    `/api/services/suggest-next-date?${search.toString()}`,
  );
}

export function listServices(params: {
  q?: string;
  customerId?: string;
  customerACUnitId?: string;
  serviceType?: string;
  fromDate?: string;
  toDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<ServiceListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set('q', params.q.trim());
  if (params.customerId?.trim()) search.set('customerId', params.customerId.trim());
  if (params.customerACUnitId?.trim()) {
    search.set('customerACUnitId', params.customerACUnitId.trim());
  }
  if (params.serviceType?.trim()) search.set('serviceType', params.serviceType.trim());
  if (params.fromDate?.trim()) search.set('fromDate', params.fromDate.trim());
  if (params.toDate?.trim()) search.set('toDate', params.toDate.trim());
  if (params.status?.trim()) search.set('status', params.status.trim());
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  return apiRequest<ServiceListResponse>(`/api/services?${search.toString()}`);
}

export function createService(
  payload: ServicePayload,
): Promise<{ serviceRecord: ServiceRecordItem }> {
  return apiRequest<{ serviceRecord: ServiceRecordItem }>('/api/services', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateService(
  id: string,
  payload: ServicePayload,
): Promise<{ serviceRecord: ServiceRecordItem }> {
  return apiRequest<{ serviceRecord: ServiceRecordItem }>(`/api/services/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteService(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/services/${id}`, {
    method: 'DELETE',
  });
}
