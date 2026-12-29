import { apiRequest } from './api';
import type { InvoiceRecord } from './invoicesApi';

export interface ReportsSummaryResponse {
  summary: {
    completedServicesCount: number;
    totalInvoicesCount: number;
    totalInvoicedAmount: number;
    totalQuotationsCount: number;
    totalQuotedAmount: number;
    paidInvoicesCount: number;
    paidInvoicesAmount: number;
    upcomingPaymentInvoicesCount: number;
    upcomingPaymentAmount: number;
  };
  paidInvoices: InvoiceRecord[];
  upcomingPaymentInvoices: InvoiceRecord[];
  charts?: {
    monthlyTrend: Array<{
      month: string;
      label: string;
      invoicedMinor: number;
      servicesCount: number;
    }>;
    serviceTypes: Array<{
      type: string;
      count: number;
    }>;
  };
}

export function getReportsSummary(params: {
  fromDate?: string;
  toDate?: string;
}): Promise<ReportsSummaryResponse> {
  const search = new URLSearchParams();
  if (params.fromDate?.trim()) search.set('fromDate', params.fromDate.trim());
  if (params.toDate?.trim()) search.set('toDate', params.toDate.trim());
  const qs = search.toString();
  return apiRequest<ReportsSummaryResponse>(
    `/api/reports/summary${qs ? `?${qs}` : ''}`,
  );
}
