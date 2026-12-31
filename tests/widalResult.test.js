import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WIDAL_ANTIGENS,
  WIDAL_DILUTIONS,
  deserializeWidalResult,
  emptyWidalResult,
  isCompleteWidalResult,
  serializeWidalResult,
  widalGroups,
  widalResultFromRows,
} from '../src/utils/widalResult.js';
import { planReportPages } from '../src/utils/reportPagination.js';
import backendWidal from '../../backend/src/utils/widalResult.js';

const completeResult = () => {
  const result = emptyWidalResult();
  for (const { key } of WIDAL_ANTIGENS) {
    for (const dilution of WIDAL_DILUTIONS) result.rows[key][dilution] = dilution === '1/20' ? '+' : '−';
  }
  result.interpretation = 'Positive';
  return result;
};

test('Widal serialization restores all 24 dilution values and the authorised interpretation', () => {
  const original = completeResult();
  const restored = deserializeWidalResult(serializeWidalResult(original));
  assert.deepEqual(restored, original);
  assert.equal(isCompleteWidalResult(restored), true);
});

test('a Widal matrix starts unselected and cannot be finalised before all entries are selected', () => {
  const result = emptyWidalResult();
  assert.equal(isCompleteWidalResult(result), false);
  assert.equal(Object.values(result.rows).flatMap(Object.values).filter(Boolean).length, 0);
});

test('only the exact Widal booked service is selected, never neighbouring serology rows', () => {
  const report = {
    bookedServices: [
      { serviceId: 'widal-service', bookableTestId: 'ARL-305', name: 'WIDAL' },
      { serviceId: 'other-service', bookableTestId: 'ARL-304', name: 'Viral Marker' },
    ],
    tests: [
      { reportItemId: 'widal-result', bookedServiceId: 'widal-service', name: 'Result' },
      { reportItemId: 'other-result', bookedServiceId: 'other-service', name: 'Result' },
    ],
  };
  const [group] = widalGroups(report);
  assert.equal(group.rows.length, 1);
  assert.equal(group.rows[0].reportItemId, 'widal-result');
});

test('the four existing Widal parameter names form one matrix through their shared booking identity', () => {
  const report = {
    bookedServices: [{ serviceId: 'parent-widal', bookableTestId: 'parent-id', name: 'Serology panel' }],
    tests: [
      ['to', 'Widal Salmonella typhi O (TO)'],
      ['th', 'Widal Salmonella typhi H (TH)'],
      ['ah', 'Widal Salmonella typhi A, H (AH)'],
      ['bh', 'Widal Salmonella typhi B, H (BH)'],
    ].map(([parameterDefId, name]) => ({ reportItemId: parameterDefId, bookedServiceId: 'parent-widal', bookableTestId: 'parent-id', parameterDefId, name })),
  };
  const [group] = widalGroups(report);
  assert.equal(group.hasVerifiedParameterMapping, true);
  assert.equal(group.rows.length, 4);
  assert.deepEqual(Object.keys(group.antigenRows), WIDAL_ANTIGENS.map((item) => item.key));
});

test('separate, Tube, and Slide Widal investigations never become the dedicated matrix', () => {
  const names = [
    'Widal Salmonella typhi O (TO)', 'Widal Salmonella typhi H (TH)',
    'Widal Salmonella typhi A, H (AH)', 'Widal Salmonella typhi B, H (BH)',
  ];
  const separate = {
    bookedServices: names.map((name, index) => ({ serviceId: 'single-' + index, name })),
    tests: names.map((name, index) => ({ reportItemId: String(index), bookedServiceId: 'single-' + index, parameterDefId: 'p' + index, name })),
  };
  assert.deepEqual(widalGroups(separate), []);
  const tube = {
    bookedServices: [{ serviceId: 'tube', name: 'Widal Tube Method' }],
    tests: names.map((name, index) => ({ reportItemId: String(index), bookedServiceId: 'tube', parameterDefId: 'p' + index, name })),
  };
  assert.deepEqual(widalGroups(tube), []);
});

test('a saved Widal payload produces one dedicated report section', () => {
  const value = serializeWidalResult(completeResult());
  const report = {
    bookedServices: [{ serviceId: 'widal-service', bookableTestId: 'ARL-305', name: 'WIDAL', categoryName: 'Immunology & Serology' }],
    tests: [{ reportItemId: 'widal-result', bookedServiceId: 'widal-service', name: 'Result', value }],
  };
  const [page] = planReportPages(report);
  assert.deepEqual(page.widalResult, completeResult());
  assert.equal(page.rows.length, 0);
});

test('a six-parameter Widal booking uses its four antigen rows and retains other observations', () => {
  const value = serializeWidalResult(completeResult());
  const antigenRows = WIDAL_ANTIGENS.map(({ key, label }) => ({
    reportItemId: key, parameterDefId: key, bookedServiceId: 'widal', name: label, value,
  }));
  const extraRows = [
    { reportItemId: 'method', bookedServiceId: 'widal', name: 'Method', value: 'Agglutination' },
    { reportItemId: 'comment', bookedServiceId: 'widal', name: 'Comment', value: 'Recorded' },
  ];
  const report = {
    bookedServices: [{ serviceId: 'widal', bookableTestId: 'catalogue-id', name: 'Widal' }],
    tests: [...antigenRows, ...extraRows],
  };
  for (const group of [widalGroups(report)[0], backendWidal.widalGroups(report)[0]]) {
    assert.equal(group.canPersist, true);
    assert.deepEqual(group.rows, antigenRows);
  }
  const [matrix, supplementary] = planReportPages(report);
  assert.deepEqual(matrix.widalResult, completeResult());
  assert.deepEqual(supplementary.rows.map(({ row }) => row.reportItemId), ['method', 'comment']);
});

test('the Widal catalogue draft maps the displayed names and replaces blank legacy controls', () => {
  const names = ['Titre', 'O (S. typhi – Somatic)', 'H (S. typhi – Flagellar)',
    'AH (S. paratyphi A)', 'BH (S. paratyphi B)', 'Widal Result'];
  const report = {
    bookedServices: [{ serviceId: 'widal', name: 'Widal' }],
    tests: names.map((name, index) => ({
      name, reportItemId: String(index), parameterDefId: String(index), bookedServiceId: 'widal',
      ...(index === 5 ? { resultConfig: { control: 'select' } } : {}),
    })),
  };
  for (const { rows, replacedRows, canPersist } of [widalGroups(report)[0], backendWidal.widalGroups(report)[0]]) {
    assert.equal(canPersist, true);
    assert.deepEqual(rows.map(row => row.name), names.slice(1, 5));
    assert.deepEqual(replacedRows.map(row => row.name), [names[0], names[5]]);
  }
});

test('conflicting redundant Widal payloads are detected instead of silently choosing one', () => {
  const first = serializeWidalResult(completeResult());
  const secondResult = completeResult();
  secondResult.interpretation = 'Negative';
  const second = serializeWidalResult(secondResult);
  assert.equal(widalResultFromRows([{ value: first }, { value: second }]).conflict, true);
});

test('malformed Widal payloads are not normalised into a potentially destructive draft', () => {
  const malformed = 'DEY-WIDAL-V1:{"version":1,"rows":[["invalid"]],"interpretation":"Positive"}';
  assert.equal(deserializeWidalResult(malformed), null);
  assert.equal(widalResultFromRows([{ value: malformed }]).hasSerializedResult, false);
});
