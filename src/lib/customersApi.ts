import { ApiError, apiRequest } from './api';

export type NotificationChannel = 'sms' | 'whatsapp' | 'email';
export type ConsentStatus = 'granted' | 'pending' | 'revoked';

export interface CustomerRecord {
  _id: string;
  fullName: string;
  phone: string;
  phoneDisplay: string;
  email?: string;
  address?: string;
  registerDate: string;
  notificationPreferences: {
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
    preferredChannel: NotificationChannel;
  };
  consent: {
    status: ConsentStatus;
    grantedAt?: string;
    revokedAt?: string;
  };
  isArchived: boolean;
  archivedAt?: string;
  unitsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPayload {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  registerDate?: string;
  notificationPreferences: {
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
    preferredChannel: NotificationChannel;
  };
  consentStatus: ConsentStatus;
}

export interface CustomerListResponse {
  items: CustomerRecord[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface CustomerDetailsResponse {
  customer: CustomerRecord;
  linkedUnitsCount: number;
  linkedServicesCount: number;
}

export type DeleteCustomerResult =
  | { action: 'deleted' | 'archived'; message: string }
  | {
      action: 'conflict';
      message: string;
      linkedUnitsCount: number;
      linkedServicesCount: number;
    };

export function listCustomers(params: {
  q?: string;
  page?: number;
  limit?: number;
  includeArchived?: boolean;
}): Promise<CustomerListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set('q', params.q.trim());
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  if (params.includeArchived) search.set('includeArchived', 'true');
  return apiRequest<CustomerListResponse>(`/api/customers?${search.toString()}`);
}

export function getCustomerDetails(id: string): Promise<CustomerDetailsResponse> {
  return apiRequest<CustomerDetailsResponse>(`/api/customers/${id}`);
}

export function createCustomer(
  payload: CustomerPayload,
): Promise<{ customer: CustomerRecord }> {
  return apiRequest<{ customer: CustomerRecord }>('/api/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCustomer(
  id: string,
  payload: CustomerPayload,
): Promise<{ customer: CustomerRecord }> {
  return apiRequest<{ customer: CustomerRecord }>(`/api/customers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteOrArchiveCustomer(
  id: string,
  archive = false,
): Promise<DeleteCustomerResult> {
  const suffix = archive ? '?archive=true' : '';
  const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL?.toString().trim() || 'http://localhost:5000';

  const response = await fetch(`${API_BASE_URL}/api/customers/${id}${suffix}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });

  const data = (await response.json().catch(() => ({}))) as {
    action?: 'deleted' | 'archived';
    message?: string;
    error?: string;
    canArchive?: boolean;
    linkedUnitsCount?: number;
    linkedServicesCount?: number;
  };

  if (response.status === 409 && data.canArchive) {
    return {
      action: 'conflict',
      message:
        data.error ||
        'Customer has linked records and cannot be permanently deleted.',
      linkedUnitsCount: data.linkedUnitsCount ?? 0,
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

export function restoreCustomer(
  id: string,
): Promise<{ customer: CustomerRecord }> {
  return apiRequest<{ customer: CustomerRecord }>(`/api/customers/${id}/restore`, {
    method: 'POST',
  });
}
