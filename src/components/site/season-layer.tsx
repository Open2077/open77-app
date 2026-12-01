"use client";

import { useEffect, useLayoutEffect } from "react";

import { Snowfall } from "@/components/site/snowfall";
import { useRoutePath } from "@/i18n/client";
import { snowForPath } from "@/lib/season";
import { syncSeason, useSeason } from "@/lib/use-season";

/** Before paint in the browser; the server has no layout to wait for. */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The part of the seasonal theme that is not CSS: the snow, where the route
 * takes some. Also keeps `<html data-season>` in step once React is running
 * (see `syncSeason`), and again whenever the tab comes back to the front.
 */
export function SeasonLayer() {
  const season = useSeason();
  const level = snowForPath(useRoutePath());

  useBeforePaint(() => {
    syncSeason();
    const onVisible = () => {
      if (!document.hidden) syncSeason();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return season === "on" && level !== "none" ? <Snowfall level={level} /> : null;
}
