import { API_BASE_URL, apiRequest, downloadPdfFile } from './api';

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'void';

export interface InvoiceItemRecord {
  _id?: string;
  description: string;
  quantity: number;
  unitPrice: number; // minor units
  lineTotal: number; // minor units
}

export interface PaymentTermsRecord {
  instructions?: string;
  bankName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  additionalInfo?: string;
}

export interface InvoiceRecord {
  _id: string;
  invoiceNumber: string;
  jobNumber: string;
  customer: string;
  customerACUnit?: string;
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
  items: InvoiceItemRecord[];
  subtotal: number;
  discount: number;
  total: number;
  invoiceDate: string;
  warrantyPeriod?: string;
  paymentTerms?: PaymentTermsRecord;
  status: InvoiceStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoicePayload {
  customerId: string;
  customerACUnitId?: string;
  invoiceNumber?: string;
  jobNumber?: string;
  invoiceDate: string;
  items: Array<{
    description: string;
    priceRs: number;
    quantity: number;
  }>;
  warrantyPeriod?: string;
  paymentTerms?: PaymentTermsRecord;
  status: InvoiceStatus;
  notes?: string;
}

export interface InvoiceListResponse {
  items: InvoiceRecord[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export function listInvoices(params: {
  q?: string;
  fromDate?: string;
  toDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<InvoiceListResponse> {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set('q', params.q.trim());
  if (params.fromDate?.trim()) search.set('fromDate', params.fromDate.trim());
  if (params.toDate?.trim()) search.set('toDate', params.toDate.trim());
  if (params.status?.trim()) search.set('status', params.status.trim());
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  return apiRequest<InvoiceListResponse>(`/api/invoices?${search.toString()}`);
}

export function getInvoice(id: string): Promise<{ invoice: InvoiceRecord }> {
  return apiRequest<{ invoice: InvoiceRecord }>(`/api/invoices/${id}`);
}

export function createInvoice(
  payload: InvoicePayload,
): Promise<{ invoice: InvoiceRecord }> {
  return apiRequest<{ invoice: InvoiceRecord }>('/api/invoices', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateInvoice(
  id: string,
  payload: InvoicePayload,
): Promise<{ invoice: InvoiceRecord }> {
  return apiRequest<{ invoice: InvoiceRecord }>(`/api/invoices/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteInvoice(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/invoices/${id}`, {
    method: 'DELETE',
  });
}

export function getInvoicePdfUrl(id: string, inline = false): string {
  return `${API_BASE_URL}/api/invoices/${id}/pdf${inline ? '?inline=true' : ''}`;
}

export function downloadInvoicePdf(
  id: string,
  invoiceNumber: string,
): Promise<void> {
  return downloadPdfFile(`/api/invoices/${id}/pdf`, `${invoiceNumber}.pdf`);
}
