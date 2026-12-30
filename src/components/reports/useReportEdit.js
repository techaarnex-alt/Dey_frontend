import { useState } from 'react';
import { api } from '../../api';
import { normalizeReportItems } from '../../utils/reportRows';
import { useApp } from '../../context/AppContext';
import { askEditPassword } from '../common/editPassword';

// The server keeps a reason with every reopened report. Staff are not asked for one.
const REOPEN_REASON = 'Edited with the edit password';

export function useReportEdit() {
  const { currentUser, syncSavedReport } = useApp();
  const [editingReport, setEditingReport] = useState(null);
  const [editError, setEditError] = useState('');

  const handleEditReport = async (report) => {
    setEditError('');
    if (!await askEditPassword(`Edit report ${report.number || ''}`.trim())) return;
    try {
      if (report.status === 'Final') {
        const id = report.backendId || report.id;
        const fresh = await api.reopenReport(id, REOPEN_REASON, report.version);
        syncSavedReport(id, fresh);
        setEditingReport({ ...report, version: fresh.version, status: fresh.status, isPartial: false,
          finalResultIds: undefined, finalisedAt: undefined, reportedOn: fresh.reportedOn,
          completing: report.isPartial, bookedServices: fresh.bookedServices, calculationInputs: fresh.calculationInputs,
          tests: normalizeReportItems(fresh.items), hasCustomItemOrder: fresh.hasCustomItemOrder });
        return;
      }
      setEditingReport({ ...report, status: 'Draft' });
    } catch (error) {
      setEditError(error.message || 'Unable to open this report for editing.');
    }
  };

  const authorized = ['administrator', 'pathologist'].includes(currentUser?.role);
  return { editingReport, setEditingReport, editError, onEdit: authorized ? handleEditReport : undefined };
}
