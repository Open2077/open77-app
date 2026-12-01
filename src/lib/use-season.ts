"use client";

import { useSyncExternalStore } from "react";

import { SEASON_ATTRIBUTE, SEASON_STORAGE_KEY, inSeason, seasonAttribute, type SeasonState } from "./season";

/**
 * The seasonal theme as React sees it (see lib/season.ts for the rules).
 *
 * `<html data-season>` is the applied state and the store: the script in
 * `<head>` writes it before the first paint, this module reads it back and
 * rewrites it when the visitor flips the switch or another tab does. The
 * prerendered HTML cannot know any of it, so hydration starts from `closed`
 * and is promoted straight after; nothing visible depends on that first value,
 * because the styles follow the attribute, not React.
 */
const listeners = new Set<() => void>();

function storedChoice(): "on" | "off" {
  try {
    return window.localStorage.getItem(SEASON_STORAGE_KEY) === "off" ? "off" : "on";
  } catch {
    // Storage can be unavailable in private mode or blocked by policy.
    return "on";
  }
}

function apply(state: SeasonState) {
  const root = document.documentElement;
  const value = seasonAttribute(state);
  if (value === null) root.removeAttribute(SEASON_ATTRIBUTE);
  else if (root.getAttribute(SEASON_ATTRIBUTE) !== value) root.setAttribute(SEASON_ATTRIBUTE, value);
}

/** The state the date and the stored choice call for. */
function wanted(): SeasonState {
  return inSeason(new Date()) ? storedChoice() : "closed";
}

function snapshot(): SeasonState {
  const value = document.documentElement.getAttribute(SEASON_ATTRIBUTE);
  return value === null ? "closed" : value === "off" ? "off" : "on";
}

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Puts the attribute back in step with the date and the stored choice. The
 * script already did this on a full page load; this covers what it cannot: the
 * development remount (Strict Mode resets `<html>` to the attributes React
 * knows), a choice made in another tab, and a tab left open across the first
 * or last day of the season.
 */
export function syncSeason() {
  const state = wanted();
  if (state === snapshot()) return;
  apply(state);
  notify();
}

function onStorageEvent(event: StorageEvent) {
  if (event.key === null || event.key === SEASON_STORAGE_KEY) syncSeason();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorageEvent);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorageEvent);
  };
}

/** Turns the theme on or off and remembers it. Does nothing out of season. */
export function setSeason(on: boolean) {
  if (snapshot() === "closed") return;
  try {
    window.localStorage.setItem(SEASON_STORAGE_KEY, on ? "on" : "off");
  } catch {
    /* optional browser storage: the choice then lasts until the next page load */
  }
  const change = () => {
    apply(on ? "on" : "off");
    notify();
  };
  // The whole palette swaps at once; a cross-fade reads as the lights changing
  // rather than as a glitch. Where the browser cannot, or motion is unwelcome,
  // it simply switches.
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && typeof document.startViewTransition === "function") document.startViewTransition(change);
  else change();
}

export function useSeason(): SeasonState {
  return useSyncExternalStore(subscribe, snapshot, () => "closed" as const);
}
