/** Design undo/redo stack (PRD: max 20 steps). */

export const MAX_UNDO = 20;

export interface HistoryStacks<T> {
  undo: T[];
  redo: T[];
}

export function createHistory<T>(): HistoryStacks<T> {
  return { undo: [], redo: [] };
}

export function historyPush<T>(stacks: HistoryStacks<T>, snapshot: T): void {
  stacks.undo.push(snapshot);
  while (stacks.undo.length > MAX_UNDO) stacks.undo.shift();
  stacks.redo.length = 0;
}

export function historyUndo<T>(stacks: HistoryStacks<T>, current: T): T | null {
  const prev = stacks.undo.pop();
  if (!prev) return null;
  stacks.redo.push(current);
  while (stacks.redo.length > MAX_UNDO) stacks.redo.shift();
  return prev;
}

export function historyRedo<T>(stacks: HistoryStacks<T>, current: T): T | null {
  const next = stacks.redo.pop();
  if (!next) return null;
  stacks.undo.push(current);
  while (stacks.undo.length > MAX_UNDO) stacks.undo.shift();
  return next;
}

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
