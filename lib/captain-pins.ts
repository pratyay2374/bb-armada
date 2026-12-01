import type { CaptainRecord } from "./captains";
import type { CaptainEntry } from "./model";

/** A record pinned at `pinnedAt`, or unpinned (the key removed) when null. */
export function withPin(
  record: CaptainRecord,
  pinnedAt: number | null,
): CaptainRecord {
  const { pinnedAt: _, ...unpinned } = record;
  return pinnedAt === null ? unpinned : { ...unpinned, pinnedAt };
}

/**
 * Pinned captains oldest pin first, so a new pin lands last and existing
 * tiles never shift; the rest keep their incoming order.
 */
export function splitPinned(captains: readonly CaptainEntry[]): {
  pinned: CaptainEntry[];
  rest: CaptainEntry[];
} {
  const pinned: CaptainEntry[] = [];
  const rest: CaptainEntry[] = [];
  for (const entry of captains)
    (entry.record.pinnedAt === undefined ? rest : pinned).push(entry);
  const at = (entry: CaptainEntry) => entry.record.pinnedAt ?? 0;
  pinned.sort(
    (a, b) => at(a) - at(b) || a.thread.id.localeCompare(b.thread.id),
  );
  return { pinned, rest };
}
