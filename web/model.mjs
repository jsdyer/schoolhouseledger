export const schoolYear = (ending) =>
  Number(ending) - 1 + "–" + String(ending).slice(-2);
export function history(a, b, years) {
  return years.map((year) => ({
    year,
    left: a.years[year] ?? null,
    right: b.years[year] ?? null,
  }));
}

export function attendanceValue(record, metric) {
  if (!record) return null;
  if (metric === "enrolled" || metric === "daily") return record[metric] ?? null;
  if (record.daily == null || !(record.enrolled > 0)) return null;
  return 100 * record.daily / record.enrolled;
}
