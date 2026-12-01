import { z } from "zod";

import type { CaptainEntry } from "./model";

/**
 * A captain is pinned when bb has its thread pinned, so bb's own Pin in the
 * thread menu is the one pin there is. Oldest pin first: a new pin lands last
 * and existing tiles never shift. The rest keep their incoming order.
 */
export function splitPinned(captains: readonly CaptainEntry[]): {
  pinned: CaptainEntry[];
  rest: CaptainEntry[];
} {
  const pinned: CaptainEntry[] = [];
  const rest: CaptainEntry[] = [];
  for (const entry of captains)
    (entry.thread.isPinned ? pinned : rest).push(entry);
  const at = (entry: CaptainEntry) => entry.thread.pinnedAt ?? 0;
  pinned.sort(
    (a, b) => at(a) - at(b) || a.thread.id.localeCompare(b.thread.id),
  );
  return { pinned, rest };
}

const recordPinSchema = z.object({
  threadId: z.string().min(1),
  pinnedAt: z.number(),
});

/**
 * Captain records once held their own pin, beside bb's thread pin. Of the
 * stored values, the ones that still do, oldest pin first.
 */
export function recordPins(
  stored: readonly unknown[],
): { threadId: string; pinnedAt: number }[] {
  return stored
    .flatMap((raw) => {
      const pin = recordPinSchema.safeParse(raw);
      return pin.success ? [pin.data] : [];
    })
    .sort((a, b) => a.pinnedAt - b.pinnedAt);
}
