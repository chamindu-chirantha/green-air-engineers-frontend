import { API_BASE_URL, apiRequest, downloadPdfFile } from './api';

export type QuotationStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'expired';

export interface QuotationItemRecord {
  _id?: string;
  description: string;
  quantity: number;
  unitPrice: number; // minor units
  lineTotal: number; // minor units
}

export interface QuotationExtraChargeRecord {
  _id?: string;
  description: string;
  amount: number; // minor units
}

export interface QuotationRecord {
  _id: string;
  quotationNumber: string;
  customer: string;
  customerSnapshot: {
    customerId?: string;
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
  };
  shopSnapshot: {
    shopName: string;
    logoUrl?: string;
    phone: string;
    email: string;
    address: string;
  };
  subject: string;
  quotationDate: string;
  items: QuotationItemRecord[];
  extraCharges: QuotationExtraChargeRecord[];
  subtotal: number;
  extraChargesTotal: number;
  discount: number;
  total: number;
  warrantyPeriod?: string;
  termsAndConditions?: string;
  status: QuotationStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationPayload {
  customerId: string;
  subject: string;
  quotationDate: string;
  items: Array<{
    description: string;
    quantity: number;
    rateRs: number;
  }>;
  extraCharges: Array<{
    description: string;
    amountRs: number;
  }>;
  warrantyPeriod?: string;
  termsAndConditions?: string;
  status: QuotationStatus;
  notes?: string;
}

export interface QuotationListResponse {
  items: QuotationRecord[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export function formatRsFromMinorUnits(minorUnits: number): string {
  const amount = (minorUnits / 100).toFixed(2);
  const [intPart, decPart] = amount.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${withCommas}.${decPart}`;
}

export function formatRsNumber(amount: number): string {
  const fixed = (Number.isFinite(amount) ? amount : 0).toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${withCommas}.${decPart}`;
}

export function listQuotations(params: {
  q?: string;
  fromDate?: string;
  toDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<QuotationListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set('q', params.q.trim());
  if (params.fromDate?.trim()) search.set('fromDate', params.fromDate.trim());
  if (params.toDate?.trim()) search.set('toDate', params.toDate.trim());
  if (params.status?.trim()) search.set('status', params.status.trim());
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  return apiRequest<QuotationListResponse>(
    `/api/quotations?${search.toString()}`,
  );
}

export function getQuotation(
  id: string,
): Promise<{ quotation: QuotationRecord }> {
  return apiRequest<{ quotation: QuotationRecord }>(`/api/quotations/${id}`);
}

export function createQuotation(
  payload: QuotationPayload,
): Promise<{ quotation: QuotationRecord }> {
  return apiRequest<{ quotation: QuotationRecord }>('/api/quotations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateQuotation(
  id: string,
  payload: QuotationPayload,
): Promise<{ quotation: QuotationRecord }> {
  return apiRequest<{ quotation: QuotationRecord }>(`/api/quotations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteQuotation(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/quotations/${id}`, {
    method: 'DELETE',
  });
}

export function getQuotationPdfUrl(id: string, inline = false): string {
  return `${API_BASE_URL}/api/quotations/${id}/pdf${inline ? '?inline=true' : ''}`;
}

export function downloadQuotationPdf(
  id: string,
  quotationNumber: string,
): Promise<void> {
  return downloadPdfFile(
    `/api/quotations/${id}/pdf`,
    `${quotationNumber}.pdf`,
  );
}
