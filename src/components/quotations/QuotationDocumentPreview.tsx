import {
  formatRsFromMinorUnits,
  type QuotationRecord,
} from '../../lib/quotationsApi';

function formatDisplayDate(dateInput: string): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return dateInput;
  const day = date.getDate();
  const suffix =
    day >= 11 && day <= 13
      ? 'th'
      : day % 10 === 1
        ? 'st'
        : day % 10 === 2
          ? 'nd'
          : day % 10 === 3
            ? 'rd'
            : 'th';
  const month = date.toLocaleString('en-US', { month: 'long' }).toUpperCase();
  return `${day}${suffix}  ${month}  ${date.getFullYear()}`;
}

export function QuotationDocumentPreview({
  quotation,
}: {
  quotation: QuotationRecord;
}) {
  const contactParts = [
    quotation.customerSnapshot.phone
      ? `Tel: ${quotation.customerSnapshot.phone}`
      : '',
    quotation.customerSnapshot.address || '',
    quotation.customerSnapshot.email || '',
  ].filter(Boolean);

  return (
    <div className="quotation-print-sheet mx-auto w-full max-w-198.5 border border-slate-300 bg-white p-8 text-black shadow-sm print:border-0 print:p-6 print:shadow-none">
      {/* Header matching official reference */}
      <div className="flex flex-col items-center gap-4 border-b-2 border-black pb-3 sm:flex-row sm:items-center">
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
            E-Mail &nbsp;greenairengineer650@gmail.com
          </p>
        </div>
      </div>

      {/* Date & Quotation Number */}
      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 px-2 font-serif text-sm">
        <p>{formatDisplayDate(quotation.quotationDate)}</p>
        <p className="text-xs text-slate-700">
          Quotation No: {quotation.quotationNumber}
        </p>
      </div>

      {/* Customer Name & Contact Details */}
      <div className="mt-5 px-2 font-serif text-sm">
        <p className="text-base">{quotation.customerSnapshot.fullName},</p>
        {contactParts.length > 0 && (
          <p className="mt-0.5 text-xs text-slate-700">
            {contactParts.join('  |  ')}
          </p>
        )}
      </div>

      {/* Centered Bold Subject */}
      <h3 className="mt-6 text-center text-sm font-bold uppercase tracking-wide text-black sm:text-base">
        {quotation.subject}
      </h3>

      <p className="mt-2 px-4 font-serif text-sm text-black">
        We refer to the inspection out by our technician and please find below
        our estimated cost.
      </p>

      {/* Bordered Quotation Table */}
      <div className="mt-4 overflow-x-auto px-2 sm:px-4">
        <table className="w-full border-collapse border border-black font-serif text-sm text-black">
          <thead>
            <tr>
              <th className="border border-black px-2.5 py-2 text-left font-normal underline">
                Description
              </th>
              <th className="w-16 border border-black px-2 py-2 text-center font-normal underline">
                Qty.
              </th>
              <th className="w-28 border border-black px-2.5 py-2 text-center font-normal underline">
                Rate Rs.
              </th>
              <th className="w-28 border border-black px-2.5 py-2 text-center font-normal underline">
                Total Rs.
              </th>
            </tr>
          </thead>
          <tbody>
            {quotation.items.map((item, idx) => (
              <tr key={item._id ?? idx}>
                <td className="border border-black px-2.5 py-2 align-top">
                  {item.description}
                </td>
                <td className="border border-black px-2 py-2 text-center align-bottom">
                  {String(item.quantity).padStart(2, '0')}
                </td>
                <td className="border border-black px-2.5 py-2 text-right align-bottom">
                  {formatRsFromMinorUnits(item.unitPrice)}
                </td>
                <td className="border border-black px-2.5 py-2 text-right align-bottom">
                  {formatRsFromMinorUnits(item.lineTotal)}
                </td>
              </tr>
            ))}

            {quotation.extraCharges.length > 0 && (
              <>
                <tr>
                  <td
                    colSpan={4}
                    className="border border-black px-2.5 py-1.5 font-sans text-xs font-bold uppercase"
                  >
                    EXTRA CHARGES
                  </td>
                </tr>
                {quotation.extraCharges.map((extra, idx) => (
                  <tr key={extra._id ?? idx}>
                    <td className="border border-black px-2.5 py-2">
                      {extra.description}
                    </td>
                    <td className="border border-black px-2 py-2" />
                    <td className="border border-black px-2.5 py-2" />
                    <td className="border border-black px-2.5 py-2 text-right font-sans font-bold">
                      {formatRsFromMinorUnits(extra.amount)}
                    </td>
                  </tr>
                ))}
              </>
            )}

            {quotation.extraCharges.length > 0 && (
              <>
                <tr>
                  <td colSpan={2} className="border-0" />
                  <td className="border border-black px-2.5 py-1.5 text-right">
                    Subtotal
                  </td>
                  <td className="border border-black px-2.5 py-1.5 text-right">
                    {formatRsFromMinorUnits(quotation.subtotal)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="border-0" />
                  <td className="border border-black px-2.5 py-1.5 text-right">
                    Extra
                  </td>
                  <td className="border border-black px-2.5 py-1.5 text-right">
                    {formatRsFromMinorUnits(quotation.extraChargesTotal)}
                  </td>
                </tr>
              </>
            )}

            <tr>
              <td colSpan={2} className="border-0" />
              <td className="border border-black px-2.5 py-2 text-right font-sans font-bold">
                Total Rs.
              </td>
              <td className="border border-black px-2.5 py-2 text-right font-sans font-bold">
                {formatRsFromMinorUnits(quotation.total)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Signature Box */}
        <div className="border border-t-0 border-black px-3 py-2 font-serif text-sm">
          <p>Green Air engineers</p>
          <p className="mt-8">..............................</p>
          <p>Manager</p>
        </div>
      </div>

      {/* Warranty & Terms & Condition */}
      <div className="mt-5 space-y-3 px-2 font-serif text-sm text-black">
        {quotation.warrantyPeriod && (
          <p>
            <span className="font-bold">Warranty Period: </span>
            {quotation.warrantyPeriod}
          </p>
        )}
        <div>
          <p className="font-bold">Terms &amp; Condition</p>
          <p className="mt-1 whitespace-pre-line">
            {quotation.termsAndConditions ||
              'This Quotation valid for five days from the date of issue.'}
          </p>
        </div>
      </div>
    </div>
  );
}
