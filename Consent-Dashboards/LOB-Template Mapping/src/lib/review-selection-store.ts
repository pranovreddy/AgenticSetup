import { useSyncExternalStore } from "react";

let selected = new Set<string>();
let snapshot: string[] = [];
const listeners = new Set<() => void>();

function emit() {
  snapshot = [...selected];
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export function useReviewSelection() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function getReviewSelectedIds() {
  return snapshot;
}

export function toggleReviewSelection(id: string) {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected = next;
  emit();
}

export function addReviewSelection(ids: string[]) {
  const next = new Set(selected);
  for (const id of ids) next.add(id);
  selected = next;
  emit();
}

export function removeReviewSelection(ids: string[]) {
  const next = new Set(selected);
  for (const id of ids) next.delete(id);
  selected = next;
  emit();
}

export function setReviewSelection(ids: string[]) {
  selected = new Set(ids);
  emit();
}

export function clearReviewSelection() {
  if (selected.size === 0) return;
  selected = new Set();
  emit();
}
