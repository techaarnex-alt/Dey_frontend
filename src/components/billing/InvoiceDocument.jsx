import React from "react";
import { DEFAULT_LAB_PROFILE } from "../../constants";
import { patientName } from "../../utils/helpers";
import "./InvoiceDocument.css";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function belowThousand(n) {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const restWords =
    rest < 20
      ? ONES[rest]
      : `${TENS[Math.floor(rest / 10)]} ${ONES[rest % 10]}`.trim();
  return [hundred ? `${ONES[hundred]} Hundred` : "", restWords]
    .filter(Boolean)
    .join(" ");
}

// Indian numbering: crore, lakh, thousand.
export function amountInWords(amount) {
  const rupees = Math.floor(Math.max(0, Number(amount) || 0));
  const paise = Math.round(((Number(amount) || 0) - rupees) * 100);
  if (!rupees && !paise) return "Zero Rupees Only";
  const parts = [];
  let n = rupees;
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${belowThousand(crore)} Crore`);
  if (lakh) parts.push(`${belowThousand(lakh)} Lakh`);
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`);
  if (n) parts.push(belowThousand(n));
  const words = parts.join(" ") + " Rupees";
  return (
    (paise ? `${words} and ${belowThousand(paise)} Paise` : words) + " Only"
  );
}

export default function InvoiceDocument({ report, patient, labProfile = {} }) {
  if (!report) return null;

  const rawTests = report.tests || [];

  // Authoritative line items:
  // 1. If report has bookedServices, use them (1 line item per booked service or panel)
  // 2. Else if report has invoice.itemSnapshots, use them
  // 3. Else fallback to report.tests with explicit test rates
  const lineItems =
    Array.isArray(report.bookedServices) && report.bookedServices.length > 0
      ? report.bookedServices.map((s) => ({
          name: s.name,
          rate: Number(
            s.rateSnapshot != null
              ? s.rateSnapshot
              : s.name?.toLowerCase() === "hemoglobin"
                ? 500
                : 0,
          ),
          testType: s.testType,
        }))
      : Array.isArray(report.invoice?.itemSnapshots) &&
          report.invoice.itemSnapshots.length > 0
        ? report.invoice.itemSnapshots.map((s) => ({
            name: s.testName,
            rate: Number(
              s.rate != null
                ? s.rate
                : s.testName?.toLowerCase() === "hemoglobin"
                  ? 500
                  : 0,
            ),
            testType: s.testType,
          }))
        : rawTests.map((t) => ({
            name: t.name,
            rate: Number(
              t.rate != null
                ? t.rate
                : t.rateSnapshot != null
                  ? t.rateSnapshot
                  : t.name?.toLowerCase() === "hemoglobin"
                    ? 500
                    : 0,
            ),
            testType: t.testType,
          }));

  const computedSubtotal = lineItems.reduce(
    (sum, item) => sum + Number(item.rate || 0),
    0,
  );
  const fee = computedSubtotal > 0 ? computedSubtotal : Number(report.fee || 0);
  const discount = Number(report.discount || 0);
  const paid = Number(report.paid || 0);
  const netFee = Math.max(0, fee - discount);
  const due = Math.max(0, netFee - paid);
  const invoiceNo =
    report.invoice?.invoiceNumber ||
    `DDP/INV/${String(report.number || "")
      .replace(/\D/g, "")
      .padStart(4, "0")}`;
  const PAGE_SIZE = 12;
  const chunks = [];
  for (let i = 0; i < lineItems.length; i += PAGE_SIZE) {
    chunks.push(lineItems.slice(i, i + PAGE_SIZE));
  }
  if (!chunks.length) chunks.push([]);

  const laboratory = { ...DEFAULT_LAB_PROFILE, ...labProfile };
  const phones = laboratory.phones?.length ? laboratory.phones : DEFAULT_LAB_PROFILE.phones;
  const registration = labProfile.certificateNumber || labProfile.medicalCertificate ||
    DEFAULT_LAB_PROFILE.certificateNumber;
  const logo = labProfile.letterheadAssetUrl || `${import.meta.env.BASE_URL}dey-logo.png`;
  const name = patientName(patient) || "-";
  const billDate = report.createdOn || report.registeredOn || "-";
  const status = due === 0 ? "Paid in full" : paid > 0 ? "Partially paid" : "Payment due";
  const age = patient?.age == null ? "-" : `${patient.age} ${patient.ageUnit || "Years"}`;

  return (
    <div className="invoice-stack">
      {chunks.map((chunk, index) => {
        const isLast = index === chunks.length - 1;
        return (
          <article className="invoice-document" key={index} aria-label={`Invoice ${invoiceNo}`}>
            <header className="invoice-brand">
              <div className="invoice-identity">
                <img className="invoice-logo" src={logo} alt="" />
                <div className="invoice-brand-name">
                  <strong>{laboratory.name || DEFAULT_LAB_PROFILE.name}</strong>
                  {registration && <span>Reg. No. {registration}</span>}
                  <address className="invoice-contact">
                    <span>{laboratory.address || DEFAULT_LAB_PROFILE.address}</span>
                    <span>{phones.join(" \u00b7 ")} | {laboratory.email || DEFAULT_LAB_PROFILE.email}</span>
                  </address>
                </div>
              </div>
              <div className="invoice-issue">
                <h2>Invoice</h2>
                <span>Invoice no. <strong>{invoiceNo}</strong></span>
                <span>Date <strong>{billDate}</strong></span>
              </div>
            </header>

            <section className="invoice-details" aria-label="Patient and booking details">
              <table aria-label="Patient details">
                <tbody>
                  <tr><th scope="row">Patient name</th><td>{name}</td></tr>
                  <tr><th scope="row">Patient ID</th><td>{patient?.id || report.patientId || "-"}</td></tr>
                  <tr><th scope="row">Age / Gender</th><td>{age} / {patient?.gender || "-"}</td></tr>
                  {patient?.mobile && <tr><th scope="row">Mobile</th><td>{patient.mobile}</td></tr>}
                </tbody>
              </table>
              <table aria-label="Booking and payment details">
                <tbody>
                  <tr><th scope="row">Report no.</th><td>{report.number || "-"}</td></tr>
                  <tr><th scope="row">Referred by</th><td>{patient?.reference || "Self"}</td></tr>
                  <tr><th scope="row">Payment mode</th><td>{report.paymentMethod || (paid > 0 ? "Cash" : "-")}</td></tr>
                  <tr>
                    <th scope="row">Payment status</th>
                    <td><span className={`invoice-status ${due ? "due" : "paid"}`}>{status}</span></td>
                  </tr>
                </tbody>
              </table>
            </section>

            <table className="invoice-table" aria-label="Billed investigations">
              <thead>
                <tr>
                  <th scope="col">S.No.</th>
                  <th scope="col">Laboratory service / investigation</th>
                  <th scope="col">Amount (&#8377;)</th>
                </tr>
              </thead>
              <tbody>
                {chunk.map((item, offset) => {
                  const number = index * PAGE_SIZE + offset + 1;
                  return (
                    <tr key={number}>
                      <td>{number}</td>
                      <td>{item.name || "-"}</td>
                      <td>{Number(item.rate || 0).toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {isLast && (
              <div className="invoice-settlement">
                <section className="invoice-words">
                  <h3>Amount in words</h3>
                  <p>{amountInWords(netFee)}</p>
                </section>
                <table className="invoice-summary" aria-label="Payment summary">
                  <tbody>
                    <tr><th scope="row">Subtotal</th><td>&#8377;{fee.toFixed(2)}</td></tr>
                    <tr><th scope="row">Discount</th><td>&#8377;{discount.toFixed(2)}</td></tr>
                    <tr className="invoice-net"><th scope="row">Grand total</th><td>&#8377;{netFee.toFixed(2)}</td></tr>
                    <tr><th scope="row">Received</th><td>&#8377;{paid.toFixed(2)}</td></tr>
                    <tr className="invoice-balance"><th scope="row">Balance due</th><td>&#8377;{due.toFixed(2)}</td></tr>
                  </tbody>
                </table>
              </div>
            )}

            <footer className="invoice-footer">
              <div>
                {isLast && <span>Computer-generated invoice. Please retain it for your records.</span>}
                {chunks.length > 1 && <span>Page {index + 1} of {chunks.length}</span>}
              </div>
              {isLast && <span className="invoice-signature">Authorised Signatory</span>}
            </footer>
          </article>
        );
      })}
    </div>
  );
}
