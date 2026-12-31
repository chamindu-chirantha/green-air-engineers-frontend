import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, Printer, Trash2 } from 'lucide-react';
import { InvoiceDocumentPreview } from '../components/invoices/InvoiceDocumentPreview';
import { InvoiceFormModal } from '../components/invoices/InvoiceFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  deleteInvoice,
  downloadInvoicePdf,
  getInvoice,
  updateInvoice,
  type InvoicePayload,
  type InvoiceRecord,
} from '../lib/invoicesApi';

export function InvoiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadInvoice = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getInvoice(id);
      setInvoice(res.invoice);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load invoice.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadInvoice();
  }, [loadInvoice]);

  async function handleSaveEdit(
    payload: InvoicePayload,
  ): Promise<InvoiceRecord> {
    if (!invoice) throw new Error('Invoice not loaded');
    const res = await updateInvoice(invoice._id, payload);
    return res.invoice;
  }

  async function handleConfirmDelete() {
    if (!invoice) return;
    try {
      await deleteInvoice(invoice._id);
      navigate('/invoices', { replace: true });
    } catch (err) {
      setDeleteOpen(false);
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete invoice.',
      );
    }
  }

  if (loading) {
    return <LoadingState label="Loading invoice..." />;
  }

  if (error || !invoice) {
    return (
      <div className="space-y-4">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Invoices
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error || 'Invoice not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-4">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Invoices
        </Link>

        <PageHeader
          title={`Invoice ${invoice.invoiceNumber}`}
          badge={invoice.status}
          description={`Customer: ${invoice.customerSnapshot.fullName} • Job No: ${invoice.jobNumber}`}
          actions={
            <>
              <Button
                variant="primary"
                icon={<Download className="h-4 w-4" />}
                onClick={() =>
                  void downloadInvoicePdf(
                    invoice._id,
                    invoice.invoiceNumber,
                  ).catch((err) =>
                    setError(
                      err instanceof ApiError
                        ? err.message
                        : 'Unable to download invoice PDF.',
                    ),
                  )
                }
              >
                Download PDF
              </Button>
              <Button
                variant="secondary"
                icon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                Print
              </Button>
              <Button
                variant="outline"
                icon={<Pencil className="h-4 w-4" />}
                onClick={() => setEditOpen(true)}
              >
                Update
              </Button>
              <Button
                variant="danger"
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </Button>
            </>
          }
        />

        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-brand-green-bright/40 bg-brand-green-bright/10 px-4 py-3 text-sm font-medium text-brand-green"
          >
            {feedback}
          </div>
        )}
      </div>

      {/* A4 Invoice Reference Preview / Print Target */}
      <InvoiceDocumentPreview invoice={invoice} />

      <InvoiceFormModal
        open={editOpen}
        editingInvoice={invoice}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setInvoice(updated);
          setFeedback('Invoice updated successfully.');
        }}
        onSaveRequest={handleSaveEdit}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${invoice.invoiceNumber}?`}
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
