/** All staff are in Addis Ababa, so times are always shown in East Africa Time. */
const TZ = "Africa/Addis_Ababa";

const shortFmt = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  day: "numeric",
  month: "short",
  timeZone: TZ,
});
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
const fullFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: TZ });

/** "14:05, 3 Dec" style, for lists. */
export const formatShort = (iso: string | Date) => shortFmt.format(new Date(iso));
/** "Thursday 3 December", for page subtitles. */
export const formatDay = (iso: string | Date) => dayFmt.format(new Date(iso));
/** "3 Dec 2026, 14:05", for history and detail views. */
export const formatFull = (iso: string | Date) => fullFmt.format(new Date(iso));
