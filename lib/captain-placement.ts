import type { CaptainEntry } from "./model";

/** The captains one list shows, in order; `folderId` is null for the ungrouped list. */
export type PlacementList = {
  folderId: string | null;
  entries: readonly CaptainEntry[];
};

export type Placement = {
  /** Whether the captain changes folder. */
  moves: boolean;
  /** Whether its place in the order changes, which a folder change always does. */
  reorders: boolean;
};

/**
 * What putting a captain before `beforeThreadId` (the end when null) in a
 * folder's list changes, or null when it would land where it already is.
 */
export function planPlacement(
  lists: readonly PlacementList[],
  threadId: string,
  target: { folderId: string | null; beforeThreadId: string | null },
): Placement | null {
  const source = lists.find((list) =>
    list.entries.some((entry) => entry.thread.id === threadId),
  );
  if (source === undefined) return null;
  if (source.folderId !== target.folderId)
    return { moves: true, reorders: true };
  const index = source.entries.findIndex(
    (entry) => entry.thread.id === threadId,
  );
  const next = source.entries[index + 1]?.thread.id ?? null;
  return target.beforeThreadId === threadId || target.beforeThreadId === next
    ? null
    : { moves: false, reorders: true };
}
