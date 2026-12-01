"use client";

import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { useMessages } from "@/i18n/client";
import { setSeason, useSeason } from "@/lib/use-season";

import styles from "./season-toggle.module.css";

/** A six-armed snowflake in the stroke style of the icon set. */
export const SNOWFLAKE =
  '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M12 2.5v19M3.77 7.25l16.46 9.5m0-9.5L3.77 16.75"/><path d="M9.6 4.2L12 6.3l2.4-2.1M9.6 19.8l2.4-2.1l2.4 2.1M3.45 10.4l3.02-1.03l-.62-3.13m14.7 7.36l-3.02 1.03l.62 3.13m2.4-7.36l-3.02-1.03l.62-3.13M3.45 13.6l3.02 1.03l-.62 3.13"/></g>';

/**
 * The switch of the seasonal theme (lib/season.ts), in the header bar. It is
 * always rendered and shown by CSS only while the season is open, so the bar
 * does not change width once React has read the date; its lit and unlit looks
 * follow `<html data-season>` for the same reason.
 */
export function SeasonToggle({ className }: { className?: string }) {
  const m = useMessages("chrome").season;
  const on = useSeason() === "on";
  return (
    <Button
      lines="none"
      icon={SNOWFLAKE}
      iconOnly
      className={cx(className, styles.toggle)}
      onClick={() => setSeason(!on)}
      aria-pressed={on}
      aria-label={on ? m.turnOff : m.turnOn}
      title={on ? m.on : m.off}
      data-season-toggle
    />
  );
}
