import { useSyncExternalStore } from "react";

export type ReviewLayout = "list" | "matcher";

function layoutFromUrl(): ReviewLayout {
  if (typeof window === "undefined") return "matcher";
  const value = new URLSearchParams(window.location.search).get("layout");
  return value === "list" ? "list" : "matcher";
}

let layout: ReviewLayout = layoutFromUrl();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function getReviewLayout(): ReviewLayout {
  return layout;
}

export function setReviewLayout(next: ReviewLayout) {
  if (layout === next) return;
  layout = next;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReviewLayout() {
  return useSyncExternalStore(subscribe, getReviewLayout, getReviewLayout);
}
