export function prepareReferenceRanges(rows = [], parameterName = 'Parameter') {
  if (!Array.isArray(rows)) throw new Error(`${parameterName}: reference ranges must be a list.`);
  const ranges = rows.map((row, index) => {
    const label = `${parameterName}, age range ${index + 1}`;
    const age = (value) => typeof value === 'number' ? value
      : typeof value === 'string' && value.trim() ? Number(value) : NaN;
    const minAge = age(row?.minAge);
    const maxAge = age(row?.maxAge);
    const gender = row?.gender ?? '';
    const ageUnit = row?.ageUnit ?? 'Years';
    if (!['', 'Male', 'Female', 'Other'].includes(gender)) throw new Error(`${label}: select a valid gender.`);
    if (!['Years', 'Months', 'Days'].includes(ageUnit)) throw new Error(`${label}: select an age unit.`);
    if (!Number.isFinite(minAge) || minAge < 0) throw new Error(`${label}: enter a minimum age of 0 or more.`);
    if (!Number.isFinite(maxAge) || maxAge < minAge) throw new Error(`${label}: maximum age must be at least the minimum age.`);
    if (typeof row?.range !== 'string' || !row.range.trim()) throw new Error(`${label}: enter a reference range.`);
    return { gender, ageUnit, minAge, maxAge, range: row.range.trim() };
  });
  ranges.forEach((row, index) => {
    if (ranges.slice(0, index).some((previous) => row.gender === previous.gender &&
      row.ageUnit === previous.ageUnit && row.minAge <= previous.maxAge && previous.minAge <= row.maxAge)) {
      throw new Error(`${parameterName}, age range ${index + 1}: ranges for the same gender and age unit must not overlap.`);
    }
  });
  return ranges;
}
