import PageHeading from '../ui/PageHeading';
import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SAMPLE_TYPES } from '../../constants';
import { date, patientName } from '../../utils/helpers';
import CategoryInvestigationPicker from './CategoryInvestigationPicker';
import './TestBooking.css';

export default function TestBooking() {
  const {
    data,
    newReportPatientId,
    newReportDoctorId,
    setNewReportDoctorId,
    createReport,
    catalogue,
    testGroups,
    bookingPickerKey,
    setBookingFee,
    setView,
  } = useApp();

  const submitting = useRef(false);
  const [creating, setCreating] = useState(false);
  const [selection, setSelection] = useState(null);
  const pickerKey = `${bookingPickerKey}-${newReportPatientId || 'none'}`;
  const currentSelection = selection?.key === pickerKey ? selection : null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting.current || !selectedBookingPatient || !currentSelection?.count) return;
    submitting.current = true;
    setCreating(true);
    try {
      await createReport(event);
    } finally {
      submitting.current = false;
      setCreating(false);
    }
  };

  const selectedBookingPatient = data.patients.find((p) => p.id === newReportPatientId);
  const selectedPatientName = selectedBookingPatient ? patientName(selectedBookingPatient) : '';

  return (
    <div className="page-container test-booking-container">
      <header className="page-head">
        <PageHeading eyebrow="TEST BOOKING" title="Test Booking" description="Select a patient and add laboratory investigations." />
      </header>
      <form className="panel patient-form" onSubmit={handleSubmit}>
        <fieldset className="test-booking-patient-details">
          <legend>Patient and billing</legend>
          <div className="form-grid">
            <label className="wide">
              <span>Patient</span>
              <input
                type="hidden"
                name="patientId"
                value={selectedBookingPatient?.id || ''}
                required
              />
              <div className="test-booking-selected-patient-box">
                <div className="test-booking-patient-main">
                  <span className="test-booking-patient-name" title={selectedPatientName || undefined}>
                    👤{' '}
                    <b>
                      {selectedBookingPatient
                        ? `${selectedBookingPatient.id} · ${patientName(
                          selectedBookingPatient
                        )}`
                        : 'No patient selected'}
                    </b>
                  </span>
                  <button
                    type="button"
                    className="secondary small"
                    onClick={() => setView('patients')}
                    title="Select a different patient from Registered Patients"
                  >
                    ⇄ Change patient from list
                  </button>
                </div>
                {selectedBookingPatient && (
                  <div
                    className="billing-patient-meta"
                    style={{ marginTop: '8px' }}
                  >
                    <span>
                      Patient ID: <b>{selectedBookingPatient.id}</b>
                    </span>
                    <span className="test-booking-meta-text" title={selectedPatientName}>
                      Name: <b>{selectedPatientName}</b>
                    </span>
                    <span>
                      Age / Gender:{' '}
                      <b>
                        {selectedBookingPatient.age}{' '}
                        {selectedBookingPatient.ageUnit || 'Years'} /{' '}
                        {selectedBookingPatient.gender}
                      </b>
                    </span>
                    <span>
                      Mobile: <b>{selectedBookingPatient.mobile || '—'}</b>
                    </span>
                    <span className="test-booking-meta-text" title={selectedBookingPatient.reference || 'Self'}>
                      Referred by:{' '}
                      <b>{selectedBookingPatient.reference || 'Self'}</b>
                    </span>
                  </div>
                )}
              </div>
            </label>
            <label>
              Referred by
              <select
                name="doctorId"
                value={
                  newReportDoctorId || selectedBookingPatient?.doctorId || ''
                }
                onChange={(event) => setNewReportDoctorId(event.target.value)}
              >
                <option value="">Self / direct walk-in</option>
                {data.doctors.map((doctor) => (
                  <option value={doctor.id} key={doctor.id}>
                    {doctor.doctorCode} · {doctor.name} (
                    {doctor.referralPercentage}%)
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sample type
              <select
                name="sampleType"
                defaultValue={selectedBookingPatient?.sampleType || 'Blood'}
                key={selectedBookingPatient?.id}
              >
                {SAMPLE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Collected on
              <input
                name="collectedOn"
                defaultValue={date()}
                placeholder="DD/MM/YYYY"
              />
            </label>
          </div>
        </fieldset>
        <fieldset className="visit-tests">
          <legend>Select tests for this visit</legend>
          <p className="field-help">
            Choose a category from the 10 main groups below to open investigations with rates. A draft report and billing entry will be created from these selections.
          </p>
          <CategoryInvestigationPicker
            key={pickerKey}
            catalogue={catalogue}
            testGroups={testGroups}
            onSelectionChange={(total, count) => {
              setSelection({ key: pickerKey, total, count });
              setBookingFee?.(total);
            }}
          />
        </fieldset>
        <div className="workspace-workflow-bar booking-confirmation-bar">
          <div role="status">
            <strong>{currentSelection?.count || 0} selected</strong>
            <span>Estimated fee: ₹{(currentSelection?.total || 0).toFixed(2)}</span>
          </div>
        <button type="submit" disabled={creating || !selectedBookingPatient || !currentSelection?.count} aria-busy={creating}>
          {creating && <span className="booking-spinner" aria-hidden="true" />}
          {creating ? 'Creating draft report…' : 'Create draft report'}
        </button>
        </div>
      </form>
    </div>
  );
}
