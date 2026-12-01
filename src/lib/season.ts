/**
 * The seasonal theme: winter in Night City.
 *
 * For a few weeks around the new year the site is offered in red, under snow.
 * It is on unless the visitor turns it off (the snowflake in the header), and
 * the choice is remembered in this browser. Outside the window below the theme
 * does not exist: nothing is applied and the switch is not shown.
 *
 * Everything visual is CSS keyed on `<html data-season>`:
 *
 * - `winter`: in season and on,
 * - `off`: in season, turned off by the visitor,
 * - no attribute: out of season.
 *
 * The pages are prerendered and cannot know the date or the choice, so
 * {@link SEASON_SCRIPT} sets the attribute while the document is parsed, before
 * the first paint. React reads it back through `useSeason` (lib/use-season.ts).
 */
export const SEASON = {
  id: "winter",
  /** First and last day, as [month, day] in the visitor's own calendar. The window may cross the new year. */
  from: [12, 1],
  until: [1, 6],
} as const;

export const SEASON_ATTRIBUTE = "data-season";
export const SEASON_STORAGE_KEY = "open77.season";

/** `on` and `off` inside the season; `closed` outside it. */
export type SeasonState = "on" | "off" | "closed";

const dayOfYear = ([month, day]: readonly [number, number]) => month * 100 + day;
const FROM = dayOfYear(SEASON.from);
const UNTIL = dayOfYear(SEASON.until);

/** Whether a date falls inside the season, both ends included. */
export function inSeason(date: Date): boolean {
  const today = dayOfYear([date.getMonth() + 1, date.getDate()]);
  return FROM <= UNTIL ? today >= FROM && today <= UNTIL : today >= FROM || today <= UNTIL;
}

/** The value of `<html data-season>` for a state; null removes the attribute. */
export function seasonAttribute(state: SeasonState): string | null {
  return state === "on" ? SEASON.id : state === "off" ? "off" : null;
}

/**
 * Runs in `<head>`, before anything is painted: the same rules as
 * {@link inSeason} and the stored choice, written out as plain ES5 because it
 * is not compiled. Storage can be unavailable (private mode, policy); the theme
 * is then simply on.
 */
export const SEASON_SCRIPT = `(function(){try{var d=new Date(),n=(d.getMonth()+1)*100+d.getDate(),a=${FROM},b=${UNTIL};if(a<=b?n<a||n>b:n<a&&n>b)return;var v=${JSON.stringify(SEASON.id)};try{if(localStorage.getItem(${JSON.stringify(SEASON_STORAGE_KEY)})==="off")v="off"}catch(e){}document.documentElement.setAttribute(${JSON.stringify(SEASON_ATTRIBUTE)},v)}catch(e){}})()`;

/** How much snow a route gets: all of it on the showcase pages, a sprinkle where people read or work, none in the admin console. */
export type SnowLevel = "full" | "light" | "none";

const SNOW: Array<[prefix: string, level: SnowLevel]> = [
  ["/admin", "none"],
  ["/design-system", "none"],
  ["/docs", "light"],
  ["/devblog", "light"],
  ["/dev-tracker", "light"],
  ["/workshop", "light"],
  ["/servers", "light"],
  ["/status", "light"],
  ["/account", "light"],
];

export function snowForPath(pathname: string): SnowLevel {
  for (const [prefix, level] of SNOW) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return level;
  }
  return "full";
}
