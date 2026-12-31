import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, Printer, Trash2 } from 'lucide-react';
import { QuotationDocumentPreview } from '../components/quotations/QuotationDocumentPreview';
import { QuotationFormModal } from '../components/quotations/QuotationFormModal';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingState } from '../components/ui/LoadingState';
import { PageHeader } from '../components/ui/PageHeader';
import { ApiError } from '../lib/api';
import {
  deleteQuotation,
  downloadQuotationPdf,
  getQuotation,
  updateQuotation,
  type QuotationPayload,
  type QuotationRecord,
} from '../lib/quotationsApi';

export function QuotationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [quotation, setQuotation] = useState<QuotationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadQuotation = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getQuotation(id);
      setQuotation(res.quotation);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load quotation.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadQuotation();
  }, [loadQuotation]);

  async function handleSaveEdit(
    payload: QuotationPayload,
  ): Promise<QuotationRecord> {
    if (!quotation) throw new Error('Quotation not loaded');
    const res = await updateQuotation(quotation._id, payload);
    return res.quotation;
  }

  async function handleConfirmDelete() {
    if (!quotation) return;
    try {
      await deleteQuotation(quotation._id);
      navigate('/quotations', { replace: true });
    } catch (err) {
      setDeleteOpen(false);
      setError(
        err instanceof ApiError ? err.message : 'Unable to delete quotation.',
      );
    }
  }

  if (loading) {
    return <LoadingState label="Loading quotation..." />;
  }

  if (error || !quotation) {
    return (
      <div className="space-y-4">
        <Link
          to="/quotations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Quotations
        </Link>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error || 'Quotation not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-4">
        <Link
          to="/quotations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Quotations
        </Link>

        <PageHeader
          title={quotation.quotationNumber}
          badge={quotation.status}
          description={quotation.subject}
          actions={
            <>
              <Button
                variant="primary"
                icon={<Download className="h-4 w-4" />}
                onClick={() =>
                  void downloadQuotationPdf(
                    quotation._id,
                    quotation.quotationNumber,
                  ).catch((err) =>
                    setError(
                      err instanceof ApiError
                        ? err.message
                        : 'Unable to download quotation PDF.',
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
                Edit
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

      {/* A4 Quotation Preview / Print Target */}
      <QuotationDocumentPreview quotation={quotation} />

      <QuotationFormModal
        open={editOpen}
        editingQuotation={quotation}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setQuotation(updated);
          setFeedback('Quotation updated successfully.');
        }}
        onSaveRequest={handleSaveEdit}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Quotation"
        description={`Are you sure you want to delete ${quotation.quotationNumber}?`}
        confirmLabel="Delete"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
