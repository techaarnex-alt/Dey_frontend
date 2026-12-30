import {
  isInterpretation,
  interpretationText,
} from "../../utils/interpretations";
import React, {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { patientName, date } from "../../utils/helpers";
import { paginateReport, planReportPages } from "../../utils/reportPagination";
import InterpretationContent from "../common/InterpretationContent";
import { richDocument } from "../../utils/interpretationPagination";
import { headingsAt } from "../../utils/reportHeadings";
import {
  isAbnormalResult,
  resolveReferenceRange,
} from "../../utils/genderReferenceRanges";
import { DoctorSignature } from "../common/Icons";
import { getResultFlag } from "../../utils/referenceRange";
import Letterhead from "../common/Letterhead";
import { DEFAULT_LAB_PROFILE } from "../../constants";
import ReportBarcode from "./ReportBarcode";
import WidalReportSection from "./WidalReportSection";
import "./ReportDocument.css";

const reportTimeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatReportedOn({ reportedOn, finalisedAt }) {
  const value = String(reportedOn || date()).trim();
  const reportedDate = value.replace(
    /^(\d{2})\/(\d{2})\/(\d{4})\b/,
    "$1-$2-$3",
  );
  if (!finalisedAt || /\d{1,2}:\d{2}/.test(value)) return reportedDate;

  const timestamp = new Date(finalisedAt);
  if (Number.isNaN(timestamp.getTime())) return reportedDate;

  return `${reportedDate}, ${reportTimeFormat.format(timestamp)}`;
}

function formatPatientCardValue(value) {
  return String(value ?? "")
    .split(/([0-9]+)/)
    .map((part, index) =>
      index % 2 === 0 ? (
        part
      ) : (
        <span className="patient-card-digits" key={index}>
          {part}
        </span>
      ),
    );
}

function formatReportPatientName(patient) {
  return patientName({
    ...patient,
    name: String(patient.name ?? "")
      .toLowerCase()
      .replace(/(^|[\s-])\p{L}/gu, (initial) => initial.toUpperCase()),
  });
}

function reportMethod(test) {
  const method = String(test.method || "").trim();
  return method && !/^sample-collection:/i.test(method) ? method : "";
}

function ageGender(patient) {
  const unit = String(patient.ageUnit || "Years").trim();
  const shortUnit = /^y/i.test(unit)
    ? "Y"
    : /^m/i.test(unit)
      ? "M"
      : /^d/i.test(unit)
        ? "D"
        : unit;
  return `${patient.age ?? ""} ${shortUnit}/${String(patient.gender || "").toUpperCase()}`.trim();
}

export default function ReportDocument({
  report,
  testGroups,
  patient,
  withoutLetterhead = false,
  pdfExport = false,
  labProfile,
}) {
  const stackRef = useRef(null);
  const initial = useMemo(
    () => planReportPages(report || {}, testGroups),
    [report, testGroups, patient?.name, patient?.id, patient?.reference, patient?.gender,
      patient?.age, patient?.ageUnit, withoutLetterhead],
  );
  const [layout, setLayout] = useState(null);
  const measured = layout?.initial === initial ? layout : null;
  const pages = measured?.pages || initial;

  useLayoutEffect(() => {
    const stack = stackRef.current;
    if (!stack || measured) return;
    let cancelled = false;
    let observer;
    let frame;
    const measure = () => {
      if (cancelled || !stack.isConnected) return;
      const paper = stack.querySelector(".report-paper");
      if (!paper?.offsetWidth || !paper.offsetHeight || !paper.getBoundingClientRect().width) {
        observer ??= new ResizeObserver(() => {
          if (paper?.offsetWidth && paper.offsetHeight) {
            observer.disconnect();
            frame = requestAnimationFrame(measure);
          }
        });
        observer.observe(paper);
        return;
      }
      const result = paginateReport(stack, initial);
      setLayout({initial, pages:result || initial, overflow:!result});
    };
    // Force style resolution before requesting the font readiness promise.
    stack.getBoundingClientRect();
    Promise.allSettled([document.fonts?.ready, ...Array.from(stack.querySelectorAll("img"), img => img.decode())])
      .then(() => {
        if (!cancelled) frame = requestAnimationFrame(measure);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [initial, measured]);


  if (!report || !patient) return null;

  const reportStatus =
    String(report.status || "").toLowerCase() === "final"
      ? "Final"
      : report.status || "Final";
  const specimen = report.sampleType || patient.sampleType || "";

  return (
    <div
      ref={stackRef}
      data-pagination-state={
        measured?.overflow
          ? "overflow"
          : measured
            ? "ready"
            : "measuring"
      }
      aria-busy={!measured}
      className={`report-stack dey-report ${!measured ? "report-measurement" : ""} ${withoutLetterhead ? "without-letterhead" : ""} ${pdfExport ? "pdf-export" : ""}`}
    >
      {pages.map((page, index) => {
        const last = index === pages.length - 1;
        // Patient details are printed where a test starts, one identity line where it continues.
        const sectionOf = (item) => (item?.blocks?.[0] || item)?.sectionIndex;
        const isFirstPage = index === 0 || sectionOf(page) !== sectionOf(pages[index - 1]);
        return (
          <article
            key={index}
            className={`report-paper ${isFirstPage ? "first-page" : "continuation-page"}`}
          >
            <div className="report-art">
              <Letterhead labProfile={labProfile} />
            </div>
            <img
              className="report-watermark"
              src={`${import.meta.env.BASE_URL}dey-logo.png`}
              alt=""
            />
            <div className="report-content">
              {(!measured || isFirstPage) && (
                <section className="dey-patient-block">
                  <div className="dey-patient-col">
                    <p>
                      <b>Name</b>
                      <span>
                        :{" "}
                        <strong className="report-patient-name">
                          {formatReportPatientName(patient).toUpperCase()}
                        </strong>
                      </span>
                    </p>
                    <p>
                      <b>Reg No</b>
                      <span>: {report.number}</span>
                    </p>
                    <p>
                      <b>Patient ID</b>
                      <span>: {patient.id}</span>
                    </p>
                    <p>
                      <b>Report Status</b>
                      <span>
                        : <strong>{reportStatus}</strong>
                      </span>
                    </p>
                  </div>
                  <div className="dey-patient-col">
                    <p>
                      <b>Age/Gender</b>
                      <span>: {ageGender(patient)}</span>
                    </p>
                    <p>
                      <b>Reg Date</b>
                      <span>
                        :{" "}
                        {formatPatientCardValue(
                          report.registeredOn || patient.registeredOn || "—",
                        )}
                      </span>
                    </p>
                    <p>
                      <b>Reported Date</b>
                      <span>
                        : {formatPatientCardValue(formatReportedOn(report))}
                      </span>
                    </p>
                    <p>
                      <b>Referred By</b>
                      <span title={String(patient.reference || "Self").toUpperCase()}>
                        : {String(patient.reference || "Self").toUpperCase()}
                      </span>
                    </p>
                    <ReportBarcode reportNumber={report.number} />
                  </div>
                </section>
              )}
              {(!measured || !isFirstPage) && (
                <div className="continuation-title">
                  <b>
                    Reg No :{" "}
                    {report.number} ·{" "}
                    <span className="report-patient-name">
                      {formatReportPatientName(patient).toUpperCase()}
                    </span>{" "}
                    ({patient.id})
                  </b>
                </div>
              )}
              {(page.blocks || [page]).map((chunk, blockIndex) => {
                const department = String(chunk.department || "").trim();
                const notesOnly = chunk.rows.length > 0 &&
                  chunk.rows.every(entry => isInterpretation(entry.row));
                return (
                  <React.Fragment key={blockIndex}>
              {department && !chunk.widalResult && !chunk.headingHidden && (
                <div className="report-department-heading">
                  <span>{department.toUpperCase()}</span>
                  {chunk.title && chunk.title !== 'Investigation' && (
                    <span className="report-investigation-heading"> - {chunk.title.toUpperCase()}</span>
                  )}
                </div>
              )}
              {chunk.widalResult ? (
                <WidalReportSection
                  department={department}
                  result={chunk.widalResult}
                />
              ) : (
                <>
                  <table
                    className={`report-table dey-table${notesOnly ? " notes-only-table" : " results-table"}`}
                  >
                    {!notesOnly && (
                      <thead>
                        <tr>
                          <th>Tests</th>
                          <th>Results</th>
                          <th>Units</th>
                          <th>Biological Reference Range</th>
                        </tr>
                      </thead>
                    )}
                    <tbody>
                      {chunk.rows.map(
                        (
                          { row: test, key, continuation, fragment, noteSize },
                          rowIndex,
                        ) => {
                          const headings = headingsAt(chunk.rows, rowIndex).filter((heading) =>
                            !department || heading.trim().toUpperCase() !== chunk.title?.trim().toUpperCase());
                          if (isInterpretation(test)) {
                            const hasPrecedingObservation =
                              rowIndex > 0 &&
                              !isInterpretation(chunk.rows[rowIndex - 1].row);
                            const fullHtmlValue =
                              test.contentFormat === "html"
                                ? richDocument(test)
                                : "";
                            const htmlValue =
                              test.contentFormat === "html"
                                ? (fragment ?? fullHtmlValue)
                                : "";
                            const startsWithMatchingHeading =
                              !continuation &&
                              test.contentFormat === "html" &&
                              Boolean(test.name?.trim()) &&
                              (() => {
                                const match = fullHtmlValue
                                  .trim()
                                  .match(
                                    /^<(?:h[1-6]|p|div)\b[^>]*>\s*(?:<(?:strong|b)\b[^>]*>)?([^<]+)(?:<\/(?:strong|b)>)?\s*<\/(?:h[1-6]|p|div)>/i,
                                  );
                                return (
                                  match &&
                                  match[1].trim().toLowerCase() ===
                                    test.name.trim().toLowerCase()
                                );
                              })();
                            const hasInlineHeading =
                              !continuation &&
                              test.contentFormat === "html" &&
                              test.name?.trim().toLowerCase() ===
                                "interpretation" &&
                              /<(?:h[1-6]|p|div)\b[^>]*>\s*(?:<(?:strong|b)\b[^>]*>)?\s*interpretation\s*(?:<\/(?:strong|b)>)?\s*<\/(?:h[1-6]|p|div)>/i.test(
                                fullHtmlValue,
                              );
                            const showHeading =
                              Boolean(test.name?.trim()) &&
                              (continuation ||
                                (!startsWithMatchingHeading &&
                                  !hasInlineHeading));
                            return (
                              <React.Fragment key={key}>
                                {headings.map((heading, depth) => (
                                  <tr className="dey-panel-row" key={depth}>
                                    <td colSpan={notesOnly ? 1 : 4}>
                                      {heading}
                                    </td>
                                  </tr>
                                ))}
                                <tr
                                  data-layout-row=""
                                  className={`report-interpretation${hasPrecedingObservation ? " report-interpretation-start" : ""}`}
                                  data-report-item-id={
                                    continuation ? undefined : test.reportItemId
                                  }
                                >
                                  <td
                                    colSpan={notesOnly ? 1 : 4}
                                    className="report-interpretation-cell"
                                  >
                                    <div
                                      className={`report-interpretation-block${noteSize ? " is-fitted" : ""}`}
                                      style={noteSize ? { "--interpretation-size": `${noteSize}px` } : undefined}
                                    >
                                      {showHeading && (
                                        <div className="report-interpretation-heading">
                                          <strong>
                                            {test.name}
                                            {continuation && " (Continued)"}
                                          </strong>
                                        </div>
                                      )}
                                      {test.contentFormat === "html" ? (
                                        <InterpretationContent
                                          contentFormat="html"
                                          value={htmlValue}
                                        />
                                      ) : (
                                        <div className="report-interpretation-plain">
                                          {fragment ?? interpretationText(test)}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              </React.Fragment>
                            );
                          }
                          const rawDisplay = test.resultDisplay;
                          const hasDisplay =
                            rawDisplay !== undefined &&
                            rawDisplay !== null &&
                            String(rawDisplay).trim() !== "";
                          const observed = continuation
                            ? (rawDisplay ?? "")
                            : hasDisplay
                              ? rawDisplay
                              : (test.value ?? "");
                          const hasObserved =
                            observed !== undefined &&
                            observed !== null &&
                            String(observed).trim() !== "";
                          const abnormal =
                            !continuation &&
                            isAbnormalResult(test, { patient, report });
                          const referenceRange = continuation
                            ? ""
                            : resolveReferenceRange(test, { patient, report })
                                .range;
                          // H or L before the value. Other abnormal results are only bold.
                          const level =
                            abnormal && hasObserved
                              ? getResultFlag(test.value || observed, referenceRange, true, patient?.gender)
                              : "";
                          const flag = level === "H" || level === "L" ? level : "";
                          const method = continuation ? "" : reportMethod(test);
                          const narrative =
                            test.testType === "document" ||
                            test.inputType === "multiline" ||
                            test.resultConfig?.control === "document" ||
                            String(observed ?? "").length > 200;
                          return (
                            <React.Fragment key={key}>
                              {headings.map((heading, depth) => (
                                <tr className="dey-panel-row" key={depth}>
                                  <td colSpan={4}>{heading}</td>
                                </tr>
                              ))}
                              <tr
                                data-layout-row=""
                                data-report-item-id={
                                  continuation ? undefined : test.reportItemId
                                }
                                className={abnormal ? "out-of-range" : ""}
                              >
                                <td>
                                  <span className="report-test-name">
                                    {(
                                      test.name || "Investigation"
                                    ).toUpperCase()}
                                    {continuation ? " (Continued)" : ""}
                                  </span>
                                  {method && (
                                    <small className="dey-method">
                                      METHOD : {method.toUpperCase()}
                                    </small>
                                  )}
                                </td>
                                <td>
                                  <span
                                    className={`report-observed${abnormal ? " is-out-of-range" : ""}`}
                                  >
                                    {flag && !narrative && (
                                      <span className="report-observed-flag">{flag}</span>
                                    )}
                                    {!narrative && (
                                      <b className="report-observed-value" title={String(observed ?? '')}>
                                        {hasObserved
                                          ? observed
                                          : continuation
                                            ? ""
                                            : "—"}
                                      </b>
                                    )}
                                  </span>
                                </td>
                                <td>{continuation ? "" : test.unit}</td>

                                <td>
                                  <span className="dey-range">
                                    {referenceRange}
                                  </span>
                                </td>
                              </tr>
                              {((narrative && hasObserved) || test.remark) && (
                                <tr className="report-narrative-row">
                                  <td colSpan={4}>
                                    {narrative && hasObserved && (
                                      <div>{observed}</div>
                                    )}
                                    {test.remark && (
                                      <small className="report-row-remark">
                                        {test.remark}
                                      </small>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        },
                      )}
                    </tbody>
                  </table>
                  {/* {specimen &&
                    (
                      <div className="dey-specimen">
                        <b>Specimen:</b>
                        <span>{String(specimen).toUpperCase()}</span>
                      </div>
                    )} */}
                </>
              )}
                  </React.Fragment>
                );
              })}
              {last && (
                <div className="report-end">
                  <b>**End Of Report**</b>
                </div>
              )}
              <footer className="signature dey-signature">
                {/* <span className="signature-authority">
                  Authorized Signatory
                </span> */}
                <span className="signature-image">
                  <DoctorSignature />
                </span>
                <b className="signature-doctor">
                  {DEFAULT_LAB_PROFILE.signatory.name} ({DEFAULT_LAB_PROFILE.signatory.designation})
                </b>
                <span className="signature-credentials">{DEFAULT_LAB_PROFILE.signatory.degrees}</span>
                <span className="signature-credentials">{DEFAULT_LAB_PROFILE.signatory.registration}</span>
                {/* <span className="signature-role">
                  Pathologist / Laboratory Director
                </span> */}
              </footer>
            </div>
            <div className="report-page-number">
              Page {index + 1} Of {pages.length}
            </div>
          </article>
        );
      })}
    </div>
  );
}
