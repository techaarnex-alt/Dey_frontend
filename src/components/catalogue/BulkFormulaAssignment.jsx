import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../api';
import './BulkFormulaAssignment.css';

const draftKey = (row) => `${row.formulaId}:${row.version}`;
const assignmentKey = (row) => JSON.stringify([row.testId, row.parameterId]);
const statusLabels = {
  ready: 'Ready', 'needs-review': 'Needs review', blocked: 'Blocked',
  skipped: 'Skipped', success: 'Success', failed: 'Failed',
};
const isConstant = (input) => input.source === 'constant' ||
  /^(isi|mnpt|meannormalpt)$/i.test(input.variable.replace(/[^a-z0-9]/gi, ''));
const batchLimit = 500;

function SamplePreview({ row }) {
  const [values, setValues] = useState(() => ({ ...row.sampleValues }));
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const dependencies = row.definition.dependencies;
  const needsConstant = dependencies.some(isConstant);
  const complete = dependencies.every(({ variable }) => values[variable] !== '' &&
    values[variable] != null && Number.isFinite(Number(values[variable])));
  const run = async (inputs) => {
    setBusy(true);
    try {
      const result = await api.formulas('/preview', 'POST', {
        definition: row.definition,
        values: Object.fromEntries(dependencies.map(({ variable }) => [variable, Number(inputs[variable])])),
      });
      setPreview({ result, inputs });
    } catch (error) {
      setPreview({ result: { message: error.message }, inputs });
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!needsConstant && complete) run(values);
    // Run the initial example once. Edits are previewed on demand.
  }, []);
  return <div className="bulk-formula-preview">
    {needsConstant && <p>Enter lab-approved values to preview. These are never saved as bindings.</p>}
    {preview && <p role="status">
      {Object.entries(preview.inputs).map(([variable, value]) => `${variable} = ${value}`).join(', ')}
      {' → '}{preview.result.status === 'CALCULATED'
        ? `${preview.result.value} ${preview.result.unit || ''}`.trim()
        : preview.result.message || preview.result.status}
    </p>}
    <details>
      <summary>{preview ? 'Try other sample values' : 'Enter sample values'}</summary>
      {dependencies.map(({ variable, requiredUnit }) =>
        <label key={variable}>{variable}{requiredUnit ? ` (${requiredUnit})` : ''}
          <input type="number" step="any" value={values[variable] ?? ''} disabled={busy}
            onChange={(event) => setValues({ ...values, [variable]: event.target.value })} />
        </label>)}
      <button type="button" className="secondary" disabled={busy || !complete} onClick={() => run(values)}>Preview sample</button>
    </details>
  </div>;
}

function BatchResults({ results }) {
  if (!results.length) return null;
  return <section className="bulk-formula-results" aria-label="Last bulk operation">
    <h3>Last operation</h3>
    <p role="status">{['success', 'failed', 'skipped'].map((status) =>
      `${results.filter((item) => item.status === status).length} ${statusLabels[status].toLowerCase()}`).join(' · ')}</p>
    <ul>{results.map((item) => <li key={item.key}>
      <strong>{statusLabels[item.status]}</strong> · {item.label}{item.reason && ` · ${item.reason}`}
    </li>)}</ul>
  </section>;
}

export default function BulkFormulaAssignment({ user, onBack }) {
  const [step, setStep] = useState('drafts');
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false);
  const request = useRef(0);
  const isDrafts = step === 'drafts';
  const canApprove = ['administrator', 'pathologist'].includes(user?.role);
  const approver = user?.name || user?.username;

  async function load(nextStep) {
    const id = ++request.current;
    setLoading(true);
    setData(null);
    setSelected([]);
    try {
      const next = nextStep === 'drafts' ? await api.bulkFormulaDrafts() : await api.bulkFormulaAssignments();
      if (request.current === id) setData(next);
    } catch (failure) {
      if (request.current === id) setError(failure.message);
    } finally {
      if (request.current === id) setLoading(false);
    }
  }
  useEffect(() => {
    setError('');
    if (canApprove) load(step);
    return () => { request.current += 1; };
  }, [step, canApprove]);

  const rows = isDrafts ? (data || []) : (data?.rows || []);
  const getKey = isDrafts ? draftKey : assignmentKey;
  const eligible = isDrafts ? [...rows.reduce((latest, row) => {
    if ((latest.get(row.formulaId)?.version ?? 0) < row.version) latest.set(row.formulaId, row);
    return latest;
  }, new Map()).values()] : rows.filter((row) => row.status === 'ready');
  const chosen = rows.filter((row) => selected.includes(getKey(row)));
  const labelFor = (row) => isDrafts
    ? `${row.definition.name} · version ${row.version}`
    : `${row.test} / ${row.parameter}`;
  const toggle = (row) => setSelected((previous) => {
    const key = getKey(row);
    if (previous.includes(key)) return previous.filter((item) => item !== key);
    if (isDrafts) previous = previous.filter((item) => !item.startsWith(row.formulaId + ':'));
    return [...previous, key];
  });
  const submit = async () => {
    if (!canApprove || !approver || locked.current || !chosen.length || chosen.length > batchLimit) return;
    const action = isDrafts ? 'Approve and enable' : 'Assign and approve';
    const subject = isDrafts ? 'formula revisions' : 'parameter assignments';
    if (!window.confirm(`${action} ${chosen.length} ${subject}?\nApprover: ${approver}`)) return;
    locked.current = true;
    setWriting(true);
    setError('');
    setResults([]);
    try {
      const outcomes = isDrafts
        ? await api.bulkFormulaDrafts(chosen.map(({ formulaId, version, expectedRevision }) => ({ formulaId, version, expectedRevision })))
        : await api.bulkFormulaAssignments(chosen.map(({ testId, parameterId, review }) => ({ testId, parameterId, review })));
      const labels = new Map(chosen.map((row) => [getKey(row), labelFor(row)]));
      setResults(outcomes.map((outcome) => ({
        ...outcome, key: getKey(outcome), label: labels.get(getKey(outcome)),
      })));
      await load(step);
    } catch (failure) {
      setError(failure.message + ' Refresh to review the current state.');
    } finally {
      setWriting(false);
      locked.current = false;
    }
  };

  return <section className="panel bulk-formulas">
    <header className="bulk-formulas-header">
      <h2>Bulk assign formulas</h2>
      <button type="button" className="secondary" disabled={writing} onClick={onBack}>Back to Formula Management</button>
    </header>
    {!canApprove ? <p role="alert">Only a pathologist or administrator can approve formulas and assignments.</p> : <>
      <nav aria-label="Bulk formula steps" className="bulk-formulas-toolbar">
        <button type="button" className={isDrafts ? '' : 'secondary'} aria-current={isDrafts ? 'step' : undefined}
          disabled={writing} onClick={() => setStep('drafts')}>1. Formulas</button>
        <button type="button" className={isDrafts ? 'secondary' : ''} aria-current={isDrafts ? undefined : 'step'}
          disabled={writing} onClick={() => setStep('assignments')}>2. Assignments</button>
      </nav>
      <p>{isDrafts ? 'Review draft revisions and sample calculations. Select one version per formula.' :
        'Review catalogue suggestions. Only unambiguous, compatible inputs from the same test can be assigned here.'}</p>
      {error && <p role="alert">{error}</p>}
      <BatchResults results={results} />
      {loading && <p role="status">{isDrafts ? 'Loading draft formulas…' : 'Checking catalogue parameters…'}</p>}
      {data && !rows.length && <p>{isDrafts ? 'No draft formula revisions.' : 'No matching formula suggestions.'}</p>}
      {!!data?.unavailable?.length && <details><summary>{data.unavailable.length} catalogue tests could not be checked</summary>
        <ul>{data.unavailable.map((item) => <li key={item.testId}>{item.test}: {item.reason}</li>)}</ul>
      </details>}
      <div className="bulk-formulas-toolbar">
        <button type="button" className="secondary" disabled={loading || writing || !eligible.length}
          onClick={() => setSelected(eligible.map(getKey))}>Select all {isDrafts ? 'latest drafts' : 'ready'}</button>
        <button type="button" className="secondary" disabled={writing || !selected.length} onClick={() => setSelected([])}>Clear selection</button>
        <span role="status">{selected.length} selected</span>
        <button type="button" disabled={loading || writing} className="secondary" onClick={() => { setError(''); load(step); }}>Refresh</button>
        <button type="button" disabled={!approver || !selected.length || selected.length > batchLimit || loading || writing} onClick={submit}>
          {writing ? 'Saving…' : isDrafts ? 'Approve and enable selected' : 'Assign and approve selected'}
        </button>
      </div>
      {selected.length > batchLimit && <p role="alert">Select at most {batchLimit} items per operation.</p>}
      {rows.length > 0 && <div className="table-scroll">
        <table className="app-table">
          <thead><tr>{(isDrafts
            ? ['Select', 'Formula', 'Expression', 'Inputs', 'Output unit', 'Sample calculation']
            : ['Select', 'Test', 'Parameter', 'Formula', 'Matched inputs', 'Unit', 'Status']
          ).map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
          <tbody>{rows.map((row) => {
            const key = getKey(row);
            return <tr key={key}>
              <td><input type="checkbox" aria-label={`Select ${labelFor(row)}`} checked={selected.includes(key)}
                disabled={writing || (!isDrafts && row.status !== 'ready')} onChange={() => toggle(row)} /></td>
              {isDrafts ? <>
                <td><strong>{row.definition.name}</strong><br />Version {row.version}{row.importedDraft && ' · Seed draft'}</td>
                <td><code>{row.definition.expression}</code></td>
                <td>{row.definition.dependencies.map((input) => `${input.variable}${input.requiredUnit ? ` (${input.requiredUnit})` : ''}${isConstant(input) ? ' · constant' : ''}`).join(', ') || '—'}</td>
                <td>{row.definition.outputUnit || '—'}</td>
                <td><SamplePreview row={row} /></td>
              </> : <>
                <td>{row.test}</td>
                <td>{row.parameter}</td>
                <td>{row.formula || '—'}</td>
                <td>{row.matchedInputs.map((input) => `${input.variable}: ${input.name || input.parameterId || input.masterTestId}${input.unit ? ` (${input.unit})` : ''}`).join(', ') || '—'}</td>
                <td>{row.unit || '—'}</td>
                <td><strong>{statusLabels[row.status]}</strong>{row.reason && <p>{row.reason}</p>}</td>
              </>}
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </>}
  </section>;
}
