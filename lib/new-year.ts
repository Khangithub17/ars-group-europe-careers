// One-off 2027 greeting. The cutoff is global and does not recur next year.
// End of 2 January 2027 (Asia/Kolkata): 3 January 00:00 IST.
export const NEW_YEAR_START=Date.parse('2026-12-31T00:00:00Z');
export const NEW_YEAR_EXPIRY=Date.parse('2027-01-02T18:30:00Z');
export const NEW_YEAR_DURATION=4800;
export const NEW_YEAR_SESSION_KEY='ars-new-year-2027-seen';
export function isNewYearActive(now:number=Date.now()){
 return Number.isFinite(now)&&now>=NEW_YEAR_START&&now<NEW_YEAR_EXPIRY;
}
export function newYearDisplayTime(now:number=Date.now()){
 return isNewYearActive(now)?Math.min(NEW_YEAR_DURATION,NEW_YEAR_EXPIRY-now):0;
}
export function copyrightYear(now:number=Date.now()){
 // The requested 2027 footer is effective immediately; subsequent years update at IST midnight.
 return Math.max(2027,new Date(now+330*60_000).getUTCFullYear());
}
