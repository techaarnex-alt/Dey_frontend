import React from 'react';

export default function ParameterReferenceRanges({ ranges = [], onChange }) {
  return (
    <div className="parameter-reference-ranges">
      <p>Optional age and gender ranges. Leave empty to use the general reference range.</p>
      {ranges.map((range, index) => {
        const change = (field, value) => onChange(ranges.map((row, rowIndex) =>
          rowIndex === index ? { ...row, [field]: value } : row));
        return (
          <fieldset key={index}>
            <legend>Age / gender range {index + 1}</legend>
            <div className="form-row-2">
              <label className="form-field">Gender
                <select value={range.gender ?? ''} onChange={(e) => change('gender', e.target.value)}>
                  <option value="">Any</option><option>Male</option><option>Female</option><option>Other</option>
                </select>
              </label>
              <label className="form-field">Age unit
                <select value={range.ageUnit ?? 'Years'} onChange={(e) => change('ageUnit', e.target.value)}>
                  <option>Years</option><option>Months</option><option>Days</option>
                </select>
              </label>
            </div>
            <div className="form-row-2">
              <label className="form-field">Minimum age
                <input type="number" min="0" step="any" required value={range.minAge ?? ''}
                  onChange={(e) => change('minAge', e.target.value === '' ? '' : e.target.valueAsNumber)} />
              </label>
              <label className="form-field">Maximum age
                <input type="number" min={range.minAge === '' ? 0 : range.minAge ?? 0} step="any" required value={range.maxAge ?? ''}
                  onChange={(e) => change('maxAge', e.target.value === '' ? '' : e.target.valueAsNumber)} />
              </label>
            </div>
            <label className="form-field">Reference range
              <input type="text" required value={range.range ?? ''} onChange={(e) => change('range', e.target.value)} />
            </label>
            <button type="button" className="cat-btn-secondary small" onClick={() => onChange(ranges.filter((_, rowIndex) => rowIndex !== index))}>
              Remove age range
            </button>
          </fieldset>
        );
      })}
      <button type="button" className="cat-btn-secondary small" onClick={() => onChange([
        ...ranges, { gender: '', ageUnit: 'Years', minAge: '', maxAge: '', range: '' },
      ])}>Add age / gender range</button>
    </div>
  );
}
