import React from 'react';
import { createRoot } from 'react-dom/client';
import ReportDocument from '../../src/components/reports/ReportDocument';
import InvoiceDocument from '../../src/components/billing/InvoiceDocument';
import '../../src/styles.css';
import '../../src/demo-theme.css';
import '../../src/dey-brand.css';
import '../../src/workspace-theme.css';

const patient = { id: 'SYNTHETIC-001', name: 'Synthetic Patient', age: 30, gender: 'Male', reference: 'Self' };
const report = {
  number: 'SYNTHETIC-REPORT', reportedOn: '28/12/2026', registeredOn: '28/12/2026', status: 'Final',
  fee: 550, paid: 400, discount: 25, paymentMethod: 'Cash',
  invoice: { invoiceNumber: 'SYN/INV/001' }, finalResultIds: ['synthetic-observation'],
  bookedServices: [{ serviceId: 'synthetic-service', name: 'Synthetic investigation', categoryName: 'Software verification', rateSnapshot: 550, parameterDefIds: ['synthetic-parameter'] }],
  tests: [{ reportItemId: 'synthetic-observation', bookedServiceId: 'synthetic-service', parameterDefId: 'synthetic-parameter', name: 'Synthetic observation', value: '5', unit: 'g/dL', range: '1 - 20' }],
};
createRoot(document.getElementById('root')).render(
  <div className="app-shell document-fixture"><style>{`
    .document-fixture { display: block !important; width: 1280px !important; }
    .document-fixture .workspace-content { width: 1200px !important; max-width: 1200px !important; padding: 0 !important; }
  `}</style><main className="workspace"><div className="workspace-content">
    <ReportDocument report={report} patient={patient} testGroups={[]} />
    <InvoiceDocument report={report} patient={patient} />
  </div></main></div>,
);
