/* Deadlines for the Deadlines page tests, on the functions functions-data.mjs
   adds: each cadence, overdue, due this week, later this month, next month
   and last month, completed this cycle, several on one day (for "+n more"),
   one-time and ongoing. Dates count from today, so the calendar's current
   month always has some. */

const G = n => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const CAD = [100000010, 100000011, 100000012, 100000013, 100000014, 100000016, 100000015];
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

export function addDeadlines(dv, today = new Date()) {
  const day = n => { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n); return iso(d); };
  /* offsets in days from today; 0 is today */
  const OFFSETS = [-40, -12, -3, 0, 0, 0, 0, 2, 5, 9, 15, 21, 28, 33, 45, 60, 75, 95, 130, -20, 3, 12, 40];
  OFFSETS.forEach((off, i) => {
    const fn = G(2000 + ((i * 5) % 32));
    const done = i % 6 === 4;
    dv.su_compliancedeadlines.push({
      su_compliancedeadlineid: G(7000 + i),
      su_name: i % 4 === 0 ? "Filing " + (i + 1) : "Report " + String.fromCharCode(65 + (i % 26)),
      _su_function_value: fn,
      su_duedate: day(off),
      su_cadence: CAD[i % CAD.length],
      su_complete: done,
      su_completeddate: done ? day(off - 2) : null
    });
  });
}
