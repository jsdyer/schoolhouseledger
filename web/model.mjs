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

// Retain absent rows so the register can distinguish a gap from a recorded zero.
export function registerRows(schools,year,metric) {
  return Object.entries(schools).map(([name,school]) => ({
    name, value:attendanceValue(school.years[year],metric),
  })).sort((a,b) => {
    if ((a.value == null) !== (b.value == null)) return a.value == null ? 1 : -1;
    return (b.value ?? 0) - (a.value ?? 0) || a.name.localeCompare(b.name, "en");
  });
}
