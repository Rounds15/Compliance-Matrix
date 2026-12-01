/* Deadline roll-forward, ported from the canvas app's RefreshDeadlines() and
   CadenceMonths() (App.pa.yaml, Formulas). Kept line-for-line equivalent so the
   page and the Power App show the same next date and status for every row.

   A deadline row stores a base due date, a cadence, and the date it was last
   completed. The next occurrence is computed, never stored:

     withinHold  completed in the last 30 days -> shows as Completed, date stays
     otherwise   step the base date forward by whole cadence periods until it
                 reaches this month; if that lands in the past and was already
                 completed on or after it, step once more */

import { addDays, addMonths, monthDiff } from "./dates.js";

export function cadenceMonths(cad) {
  const c = String(cad || "").trim();
  const is = list => list.includes(c);
  if (is(["Monthly"])) return 1;
  if (is(["Bi-monthly", "Bimonthly", "Every 2 Months"])) return 2;
  if (is(["Quarterly"])) return 3;
  if (is(["Semiannual", "Semi-Annual", "Semi-Annually", "Semiannually"])) return 6;
  if (is(["Annual", "Annually", "Yearly"])) return 12;
  /* Biennial and Every 2 years (two su_cadence options) are the same 24 months */
  if (is(["Biennial", "Biennially"])) return 24;
  if (is(["Triennial", "Triennially"])) return 36;
  /* the su_cadence options Every 2 years to Every 10 years, and the same
     words as SharePoint text, in either case */
  const years = /^every\s+(\d+)\s+years?$/i.exec(c);
  if (years && +years[1] >= 2 && +years[1] <= 10) return 12 * +years[1];
  return 0;
}

export const HOLD_DAYS = 30;

/* base, lastDone, today: local-midnight Dates (base/lastDone may be null). */
export function nextOccurrence(base, cadence, lastDone, today) {
  const mp = cadenceMonths(cadence);
  const withinHold = !!lastDone && today <= addDays(lastDone, HOLD_DAYS);
  let next;
  if (withinHold) {
    next = base;
  } else if (mp === 0 || !base) {
    next = base;
  } else {
    // Power Fx RoundDown(x, 0) truncates toward zero; Max(0, ...) keeps it >= 0.
    const n = Math.max(0, Math.trunc(monthDiff(base, today) / mp));
    const cand = addMonths(base, n * mp);
    next = (cand < today && lastDone && lastDone >= cand) ? addMonths(cand, mp) : cand;
  }
  const status = withinHold ? "Completed" : (next && today > next ? "Overdue" : "Upcoming");
  return { next, withinHold, status };
}

/* An administrator changing a deadline's cadence: the next due date under
   the new cadence, counted from the last completion (one new period after
   it) or, when it was never completed, from the current due date, then
   rolled forward the way the page and the reminder flow roll every row.
   A cadence with no period (One-time, Ongoing) keeps the current date.
   Returns a local-midnight Date, or null when there is nothing to count
   from. */
export function recalcDue({ cadence, lastDone, currentDue, today }) {
  const mp = cadenceMonths(cadence);
  if (mp === 0) return currentDue || null;
  const base = lastDone ? addMonths(lastDone, mp) : currentDue;
  if (!base) return null;
  return nextOccurrence(base, cadence, lastDone, today).next;
}
