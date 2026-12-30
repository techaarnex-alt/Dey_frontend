import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareReferenceRanges } from '../src/components/catalogue/parameterReferenceRanges.js';

const row = { gender: 'Male', ageUnit: 'Years', minAge: 0, maxAge: 18, range: ' 1-2 ' };

test('optional ranges and loaded numeric strings produce valid API values', () => {
  assert.deepEqual(prepareReferenceRanges(), []);
  assert.deepEqual(prepareReferenceRanges([{ ...row, minAge: '0', maxAge: '18' }]), [{ ...row, range: '1-2' }]);
});

test('incomplete and invalid ranges identify the parameter and row', () => {
  for (const patch of [{ minAge: '' }, { minAge: ' ' }, { minAge: null }, { minAge: -1 },
    { maxAge: '' }, { maxAge: -1 }, { range: ' ' }, { ageUnit: 'weeks' }, { gender: 'invalid' }]) {
    assert.throws(() => prepareReferenceRanges([{ ...row, ...patch }], 'CBC - Hb'), /CBC - Hb, age range 1:/);
  }
});

test('overlaps include shared endpoints but allow different genders and units', () => {
  assert.throws(() => prepareReferenceRanges([row, { ...row, minAge: 18, maxAge: 30 }]), /must not overlap/);
  assert.equal(prepareReferenceRanges([row, { ...row, gender: 'Female' }, { ...row, ageUnit: 'Days' }]).length, 3);
});
