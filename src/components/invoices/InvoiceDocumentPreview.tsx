import type { InvoiceRecord } from '../../lib/invoicesApi';
import { formatRsFromMinorUnits } from '../../lib/quotationsApi';

function formatInvoiceDate(dateInput: string): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function formatQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty).padStart(2, '0') : String(qty);
}

export function InvoiceDocumentPreview({
  invoice,
}: {
  invoice: InvoiceRecord;
}) {
  const pt = invoice.paymentTerms;
  const paymentLines = [
    pt?.bankName,
    pt?.accountNumber,
    pt?.accountHolderName,
    pt?.instructions,
    pt?.additionalInfo,
  ].filter((v): v is string => Boolean(v && v.trim()));

  return (
    <div className="invoice-print-sheet mx-auto w-full max-w-[794px] border border-slate-300 bg-white p-8 text-black shadow-sm print:border-0 print:p-6 print:shadow-none">
      {/* Header matching official GREEN AIR ENGINEERS invoice reference */}
      <div className="flex flex-col items-center gap-4 border-b-2 border-black pb-2.5 sm:flex-row sm:items-center">
        <img
          src="/green-air-logo.jpg"
          alt="GREEN AIR ENGINEERS"
          className="h-24 w-auto shrink-0 object-contain"
        />
        <div className="flex-1 text-center">
          <h2 className="text-xl font-bold tracking-wide text-black sm:text-2xl">
            GREEN AIR ENGINEERS (PVT)LTD.
          </h2>
          <p className="mt-1 text-xs text-black sm:text-sm">
            No.23/1A,Hikgahawatta Mw, Diuvlpitiya , Boralesgamuwa.
          </p>
          <p className="text-xs text-black sm:text-sm">
            Tel : 0766691729 / 0759643917
          </p>
          <p className="text-xs text-black sm:text-sm">
            E-Mail :{' '}
            <span className="text-[#087DB5] underline">
              greenairengineer650@gmail.com
            </span>
          </p>
        </div>
      </div>

      {/* Centered INVOICE title */}
      <h3 className="mt-1.5 text-center text-base font-bold tracking-wider text-black">
        INVOICE
      </h3>

      {/* Side-by-side Customer & Invoice Info Boxes */}
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <table className="w-full border-collapse border border-black text-xs font-bold text-black">
          <tbody>
            <tr>
              <td className="w-24 border border-black px-2 py-1.5">Customer :</td>
              <td className="border border-black px-2 py-1.5">
                {invoice.customerSnapshot.fullName}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5">Address :</td>
              <td className="border border-black px-2 py-1.5">
                {invoice.customerSnapshot.address || '—'}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5">Contact :</td>
              <td className="border border-black px-2 py-1.5">
                {invoice.customerSnapshot.phone}
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse border border-black text-xs font-bold text-black">
          <tbody>
            <tr>
              <td className="w-28 border border-black px-2 py-1.5">
                Invoice No :
              </td>
              <td className="border border-black px-2 py-1.5">
                {invoice.invoiceNumber}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5">Date :</td>
              <td className="border border-black px-2 py-1.5">
                {formatInvoiceDate(invoice.invoiceDate)}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5">Job No :</td>
              <td className="border border-black px-2 py-1.5">
                {invoice.jobNumber}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Bordered Invoice Item Table with green shaded columns & Total section */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full border-collapse text-xs font-bold text-black">
          <thead>
            <tr>
              <th className="w-12 border border-black px-2 py-2 text-center">
                No
              </th>
              <th className="border border-black px-2.5 py-2 text-center">
                Description
              </th>
              <th className="w-28 border border-black px-2 py-2 text-center">
                Price
                <br />
                (RS)
              </th>
              <th className="w-16 border border-black px-2 py-2 text-center">
                Qty
              </th>
              <th className="w-32 border border-black px-2 py-2 text-center">
                Total
                <br />
                (Rs)
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => (
              <tr key={item._id ?? idx}>
                <td className="border border-black bg-[#A9D08E] px-2 py-1.5 text-center">
                  {String(idx + 1).padStart(2, '0')}
                </td>
                <td className="border border-black bg-white px-2.5 py-1.5 text-left">
                  {item.description}
                </td>
                <td className="border border-black bg-[#A9D08E] px-2 py-1.5 text-right">
                  {formatRsFromMinorUnits(item.unitPrice)}
                </td>
                <td className="border border-black bg-white px-2 py-1.5 text-center">
                  {formatQty(item.quantity)}
                </td>
                <td className="border border-black bg-[#A9D08E] px-2 py-1.5 text-right">
                  {formatRsFromMinorUnits(item.lineTotal)}
                </td>
              </tr>
            ))}

            {/* Green Total Section */}
            <tr>
              <td colSpan={2} className="border-0" />
              <td
                colSpan={2}
                className="border border-black bg-[#A9D08E] px-3 pb-3 pt-8 text-right text-base font-bold"
              >
                Total
              </td>
              <td className="border border-black bg-[#A9D08E] px-2 pb-3 pt-8 text-right text-sm font-bold underline">
                {formatRsFromMinorUnits(invoice.total)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Warranty Period & Payment Terms */}
      <div className="mt-8 grid gap-6 px-2 text-xs text-black sm:grid-cols-2">
        <div>
          <p className="text-sm font-bold">Warranty Period :</p>
          <p className="mt-1.5 pl-4 font-medium">
            {invoice.warrantyPeriod?.trim() || 'No Warranty'}
          </p>
        </div>

        <div>
          <p className="text-sm font-bold">Payment Terms :</p>
          {paymentLines.length > 0 ? (
            <div className="mt-1.5 space-y-0.5 pl-2 font-medium">
              {paymentLines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          ) : (
            <p className="mt-1.5 pl-2 text-slate-600">—</p>
          )}
        </div>
      </div>

      {/* Three Signature Areas */}
      <div className="mt-14 grid grid-cols-3 gap-6 text-center text-xs font-bold text-black">
        <div>
          <div className="mx-auto w-36 border-t border-slate-500 pt-1">
            Customer Signature
          </div>
        </div>
        <div>
          <div className="mx-auto w-36 border-t border-slate-500 pt-1">
            Customer Name
          </div>
        </div>
        <div>
          <div className="mx-auto w-40 border-t border-slate-500 pt-1">
            For Green Air Engineers
          </div>
        </div>
      </div>

      {/* Footer */}
      <p className="mt-8 text-center text-sm font-bold tracking-wide text-black">
        THANK YOU FOR CHOOSING GREEN AIR ENGINEERS(PVT)LTD.
      </p>
    </div>
  );
}
