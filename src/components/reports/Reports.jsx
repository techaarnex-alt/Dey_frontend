import PageHeading from '../ui/PageHeading';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useReportEdit } from './useReportEdit';
import ResultForm from '../results/ResultForm';
import ReportList from './ReportList';
import EditReportModal from './EditReportModal';
import './Reports.css';
import { patientName } from '../../utils/helpers';

export default function Reports() {
  const { finalReports, data, openReport, finalise, reportsStatus, syncWithBackend } = useApp();
  const { editingReport, setEditingReport, editError, onEdit } = useReportEdit();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const search = query.trim().toLowerCase();
  const patientsById = new Map(data.patients.flatMap((patient) =>
    [patient.id, patient.backendId].filter(Boolean).map((id) => [id, patient])
  ));
  const visibleReports = finalReports.filter((report) => {
    if (status !== 'all' && Boolean(report.isPartial) !== (status === 'partial')) return false;
    if (!search) return true;
    const patient = patientsById.get(report.patientId) || report.patientSnapshot;
    return [report.number, patientName(patient), patient?.id, patient?.mobile]
      .some((value) => String(value ?? '').toLowerCase().includes(search));
  });
  const editingPatient = editingReport
    ? data.patients.find(
        (p) => p.id === editingReport.patientId || p.backendId === editingReport.patientId
      )
    : null;

  if (editingReport?.completing) return <div className="page-container result-entry-container">
    <button type="button" className="secondary" onClick={() => setEditingReport(null)}>Back to reports</button>
    <ResultForm key={editingReport.id} report={editingReport} patient={editingPatient || editingReport.patientSnapshot} onFinalise={finalise} />
  </div>;

  return (
    <div className="page-container reports-container">
      <header className="page-head">
        <PageHeading eyebrow="REPORTS" title="Reports & Delivery" description="Review final reports, manage corrections and prepare delivery." />
      </header>
      <section className="panel reports-panel" aria-busy={reportsStatus === 'loading'}>
        {editError && <div className="catalogue-error-banner" role="alert">{editError}</div>}
        {reportsStatus === 'loading' ? (
          <div role="status" className="result-loader">
            <span aria-hidden="true" className="result-loader-spinner" />
            Loading reports…
          </div>
        ) : reportsStatus === 'error' ? (
          <div role="alert" className="result-loader">
            Could not load reports.
            <button type="button" className="secondary" onClick={() => syncWithBackend('reports')}>Retry</button>
          </div>
        ) : (
          <>
          <div className="workspace-filter-bar">
            <label>Find a report<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Patient or report number" /></label>
            <label>Report status<select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All reports</option>
              <option value="final">Final</option>
              <option value="partial">Partial</option>
            </select></label>
            <span role="status">{visibleReports.length} of {finalReports.length} reports</span>
          </div>
          <ReportList
            reports={visibleReports}
            patients={data.patients}
            onOpen={openReport}
            onEdit={onEdit}
            emptyMessage={finalReports.length ? 'No reports match these filters.' : 'No final reports yet.'}
          />
          </>
        )}
      </section>

      {editingReport && (
        <EditReportModal
          key={editingReport.id}
          report={editingReport}
          patient={editingPatient}
          isOpen={Boolean(editingReport)}
          onClose={() => setEditingReport(null)}
        />
      )}
    </div>
  );
}
