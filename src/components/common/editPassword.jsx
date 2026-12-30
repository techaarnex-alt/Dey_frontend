import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LuLock, LuX } from 'react-icons/lu';
import { api } from '../../api';
import '../patients/EditPatientModal.css';
import './editPassword.css';

function EditPasswordDialog({ title, onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const input = useRef(null);
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onDone(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { if (!checking) input.current?.focus(); }, [checking]);

  async function submit(event) {
    event.preventDefault();
    if (!password || checking) return;
    setChecking(true);
    setError('');
    try {
      await api.unlockEditing(password);
      onDone(true);
    } catch (err) {
      setError(err.message || 'Could not check the password.');
      setPassword('');
      setChecking(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-password-title">
      <form className="modal-container edit-password-modal" onSubmit={submit} autoComplete="off">
        <button type="button" className="edit-password-close" aria-label="Close" onClick={() => onDone(false)}><LuX aria-hidden="true" /></button>
        <span className="edit-password-icon"><LuLock aria-hidden="true" /></span>
        <h2 id="edit-password-title">{title}</h2>
        <label htmlFor="edit-password">Edit password</label>
        <input id="edit-password" ref={input} type="password" autoComplete="new-password" value={password}
          disabled={checking} aria-invalid={Boolean(error)} onChange={(event) => setPassword(event.target.value)} />
        {error && <p role="alert">{error}</p>}
        <div className="edit-password-actions">
          <button type="button" className="secondary" onClick={() => onDone(false)}>Cancel</button>
          <button type="submit" disabled={!password || checking}>{checking ? 'Checking...' : 'Continue'}</button>
        </div>
      </form>
    </div>
  );
}

// Resolves to true once the server has accepted the password, false on cancel.
export function askEditPassword(title) {
  return new Promise((resolve) => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    root.render(<EditPasswordDialog title={title} onDone={(allowed) => {
      root.unmount();
      host.remove();
      resolve(allowed);
    }} />);
  });
}
