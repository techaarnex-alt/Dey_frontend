import PageHeading from '../ui/PageHeading';
import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import './Doctors.css';

export function DoctorRow({ doctor, onSave, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    if (!window.confirm(`Delete ${doctor.name} (${doctor.doctorCode}) from referring doctors? Existing reports will be kept.`)) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(doctor);
    } catch (err) {
      setError(err.message || 'Could not delete doctor.');
    } finally {
      setDeleting(false);
    }
  }
  const [draft, setDraft] = useState(doctor);
  useEffect(() => setDraft(doctor), [doctor]);

  const update = (field, value) =>
    setDraft((current) => ({ ...current, [field]: value }));

  const isChanged = [
    'name',
    'specialty',
    'mobile',
    'address',
    'referralPercentage',
  ].some(
    (field) => String(draft[field] ?? '') !== String(doctor[field] ?? '')
  );

  return (
    <tr>
      <td>
        <input
          aria-label={`Name for ${doctor.name}`}
          value={draft.name}
          onChange={(event) => update('name', event.target.value)}
          placeholder="Doctor or clinic name"
        />
        <small>{doctor.doctorCode} · Referring doctor</small>
      </td>
      <td>
        <input
          aria-label={`Specialty for ${doctor.name}`}
          value={draft.specialty}
          onChange={(event) => update('specialty', event.target.value)}
          placeholder="Specialty"
        />
      </td>
      <td>
        <input
          aria-label={`Mobile for ${doctor.name}`}
          value={draft.mobile}
          onChange={(event) => update('mobile', event.target.value)}
          inputMode="numeric"
          placeholder="Mobile number"
        />
      </td>
      <td>
        <input
          aria-label={`Clinic address for ${doctor.name}`}
          value={draft.address}
          onChange={(event) => update('address', event.target.value)}
          placeholder="Clinic / hospital address"
        />
      </td>
      {/* <td>
        <input type="number" min="0" max="100" step="any"
          aria-label={`Referral percentage for ${doctor.name}`}
          value={draft.referralPercentage ?? 0}
          onChange={(event) => update('referralPercentage', event.target.value)} />
      </td> */}
      <td>
        <button
          type="button"
          className="secondary percentage-save"
          disabled={deleting || !isChanged || draft.referralPercentage === '' ||
            draft.referralPercentage < 0 || draft.referralPercentage > 100}
          onClick={() => onSave(doctor.id, draft)}
        >
          Save
        </button>
        {onDelete && <button type="button" className="secondary doctor-delete"
          aria-label={`Delete ${doctor.name}`} disabled={deleting} onClick={remove}>
          {deleting ? 'Deleting…' : 'Delete'}
        </button>}
        {error && <div role="alert">{error}</div>}
      </td>
    </tr>
  );
}

export default function Doctors({
  doctors: propDoctors,
  onSave: propOnSave,
}) {
  const app = useApp();
  const doctors = propDoctors || app.data.doctors;
  const onSave = propOnSave || app.updateDoctor;
  const addDoctor = app.addDoctor;
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const visibleDoctors = doctors.filter((doctor) =>
    !search || [doctor.name, doctor.doctorCode, doctor.specialty, doctor.mobile, doctor.address]
      .some((value) => String(value ?? '').toLowerCase().includes(search))
  );

  return (
    <div className="page-container doctors-container">
      <header className="page-head">
        <PageHeading eyebrow="REFERRING DOCTORS" title="Referring Doctors" description="Manage contact details for referring doctors and clinics." />
      </header>

      <form className="panel catalogue-form doctor-form" onSubmit={addDoctor}>
        <header>
          <div>
            <h2>Add referring doctor</h2>
            <p>
              Save the clinic contact details for future reference.
            </p>
          </div>
        </header>
        <div className="form-grid doctor-add-grid">
          <label>
            Doctor name
            <input
              name="name"
              placeholder="e.g. Dr. A. Sharma"
              required
            />
          </label>
          <label>
            Specialty
            <input
              name="specialty"
              placeholder="e.g. General Medicine"
            />
          </label>
          <label>
            Mobile
            <input
              name="mobile"
              inputMode="numeric"
              placeholder="10-digit mobile number"
            />
          </label>
          {/* <label>
            Referral %
            <input name="referralPercentage" type="number" min="0" max="100"
              step="any" defaultValue="0" required />
          </label> */}
          <label className="wide">
            Clinic address
            <input
              name="address"
              placeholder="Clinic / hospital address"
            />
          </label>
        </div>
        <button className="doctor-save-button">Save doctor</button>
      </form>

      <section className="panel doctor-directory">
        <header className="doctor-directory-head">
          <h2>Saved referring doctors</h2>
          <span className="directory-count" role="status">{visibleDoctors.length} of {doctors.length} doctors</span>
        </header>
        <div className="workspace-filter-bar">
          <label>Find a doctor<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, clinic, code or mobile" /></label>
        </div>

        <div className="table-scroll">
          <table className="app-table doctors-table">
            <thead>
              <tr>
                <th>Doctor / organisation</th>
                <th>Specialty</th>
                <th>Mobile</th>
                <th>Clinic address</th>
                {/* <th>Referral %</th>
                <th>Today (earned)</th>
                <th>Monthly (earned)</th>
                <th>Yearly (earned)</th> */}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleDoctors.length ? (
                visibleDoctors.map((doctor) => (
                  <DoctorRow
                    key={doctor.id}
                    doctor={doctor}
                    onDelete={['administrator', 'receptionist'].includes(app.currentUser?.role) ? app.deleteDoctor : undefined}
                    onSave={onSave}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="empty">
                    {doctors.length ? 'No doctors match your search.' : 'No referring doctors saved yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
