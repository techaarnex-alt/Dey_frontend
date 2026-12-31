import React from 'react';
import { DEFAULT_LAB_PROFILE } from '../../constants';
import './Letterhead.css';

const asset = (name) => `${import.meta.env.BASE_URL}${name}`;

// Addresses are saved on one line. The letterhead breaks after the third part
// ("C-53 Highway Plaza, Udyan-II, / Opp. Sardar Patel ...") and omits state and PIN.
function addressLines(address) {
  const parts = String(address || '').split(',').map((part) => part.trim()).filter(Boolean);
  if (/\d{6}/.test(parts.at(-1) || '')) parts.pop();
  if (parts.length < 3) return [parts.join(', ')];
  return [`${parts.slice(0, 2).join(', ')},`, `${parts.slice(2).join(', ')}.`];
}

/** Printed report letterhead. Fills its A4 parent. */
export default function Letterhead({ labProfile = {} }) {
  const lab = { ...DEFAULT_LAB_PROFILE, ...labProfile };
  const phones = lab.phones?.length ? lab.phones : DEFAULT_LAB_PROFILE.phones;
  const certificate = lab.certificateNumber || lab.medicalCertificate;
  return (
    <div className="dey-letterhead">
      <svg className="dey-letterhead-bar" aria-hidden="true"><rect width="100%" height="100%" fill="#0f75b8" /></svg>
      <header className="dey-letterhead-header">
        <img className="dey-letterhead-logo" src={asset('dey-logo.png')} alt="" />
        <div className="dey-letterhead-details">
          {certificate && <span>Reg. No. : {certificate}</span>}
          <strong className="dey-letterhead-name">{String(lab.name).toUpperCase()}</strong>
          <div className="dey-letterhead-address-row">
            <address>{addressLines(lab.address).map((line) => <span key={line}>{line}</span>)}</address>
            <img className="dey-letterhead-microscope" src={asset('dey-microscope.png')} alt="" />
          </div>
        </div>
        <div className="dey-letterhead-contact">
          <span>Mob. : {phones.join(', ')}</span>
          <span>E-mail : {lab.email || DEFAULT_LAB_PROFILE.email}</span>
          <div className="dey-letterhead-timings">
            <span>Timing :</span>
            {DEFAULT_LAB_PROFILE.timings.map((line) => <span key={line}>{line}</span>)}
          </div>
        </div>
      </header>
      <footer>
        <p>{DEFAULT_LAB_PROFILE.services.map((service) => `• ${service}`).join(' ')}</p>
        <b>Reports to be correlated with Clinical Findings, Not for medico legal Purpose.</b>
      </footer>
    </div>
  );
}
