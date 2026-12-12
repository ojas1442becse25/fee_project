export function getMarksError(value) {
  if (!String(value ?? '').trim()) return 'Please enter your marks percentage.';
  const marks = Number(value);
  if (!Number.isFinite(marks)) return 'Marks must be a valid number.';
  if (marks < 0 || marks > 100) return 'Marks must be between 0% and 100%.';
  return '';
}
