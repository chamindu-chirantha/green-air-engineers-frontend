import { apiRequest } from './api';

export type ReminderCategory =
  | 'upcoming'
  | 'sent'
  | 'failed'
  | 'overdue'
  | 'all';

export type ReminderStatus =
  | 'pending'
  | 'sent'
  | 'failed'
  | 'dismissed'
  | 'cancelled';

export interface ReminderCustomerRef {
  _id: string;
  fullName: string;
  phone: string;
  phoneDisplay?: string;
}

export interface ReminderAcUnitRef {
  _id: string;
  brand: string;
  modelName: string;
  acType: string;
}

export interface ReminderRecord {
  _id: string;
  serviceRecord: string;
  customer: ReminderCustomerRef | string;
  customerACUnit?: ReminderAcUnitRef | string;
  nextServiceDate: string;
  dueDate: string;
  channel: 'sms' | 'whatsapp' | 'email' | 'in_app';
  status: ReminderStatus;
  idempotencyKey: string;
  attempts: number;
  lastAttemptAt?: string;
  sentAt?: string;
  lastError?: string;
}

export interface NotificationLogRecord {
  _id: string;
  reminder: string;
  channel: string;
  attemptTime: string;
  providerMessageId?: string;
  status: 'sent' | 'failed';
  errorDetails?: string;
}

export interface ReminderListResponse {
  items: ReminderRecord[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export function listReminders(params: {
  category: ReminderCategory;
  page?: number;
  limit?: number;
}): Promise<ReminderListResponse> {
  const search = new URLSearchParams({ category: params.category });
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  return apiRequest<ReminderListResponse>(
    `/api/reminders?${search.toString()}`,
  );
}

export function getDashboardAlerts(): Promise<{
  alerts: ReminderRecord[];
  count: number;
}> {
  return apiRequest<{ alerts: ReminderRecord[]; count: number }>(
    '/api/reminders/dashboard-alerts',
  );
}

export function getReminderLogs(
  id: string,
): Promise<{ logs: NotificationLogRecord[] }> {
  return apiRequest<{ logs: NotificationLogRecord[] }>(
    `/api/reminders/${id}/logs`,
  );
}

export function retryReminder(
  id: string,
): Promise<{ outcome: { status: string }; reminder: ReminderRecord }> {
  return apiRequest<{ outcome: { status: string }; reminder: ReminderRecord }>(
    `/api/reminders/${id}/retry`,
    { method: 'POST' },
  );
}

export function dismissReminder(
  id: string,
): Promise<{ reminder: ReminderRecord }> {
  return apiRequest<{ reminder: ReminderRecord }>(
    `/api/reminders/${id}/dismiss`,
    { method: 'POST' },
  );
}

export function processDueRemindersNow(): Promise<{
  processed: number;
  sent: number;
  failed: number;
}> {
  return apiRequest<{ processed: number; sent: number; failed: number }>(
    '/api/reminders/process-due',
    { method: 'POST' },
  );
}
