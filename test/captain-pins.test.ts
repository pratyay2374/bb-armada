import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { describe, expect, it } from "vitest";
import { splitPinned, withPin } from "../lib/captain-pins";
import { parseStoredCaptain, type CaptainRecord } from "../lib/captains";
import type { CaptainEntry } from "../lib/model";

const captain = (id: string, pinnedAt?: number): CaptainEntry =>
  ({
    thread: { id } as PluginSidebarThread,
    record: {
      threadId: id,
      avatar: { style: "micah", seed: id },
      createdAt: "2026-01-01T00:00:00.000Z",
      ...(pinnedAt === undefined ? {} : { pinnedAt }),
    },
  }) as CaptainEntry;

const ids = (entries: readonly CaptainEntry[]) =>
  entries.map((entry) => entry.thread.id);

describe("splitPinned", () => {
  it("puts pins in pin order and keeps the rest in their incoming order", () => {
    const { pinned, rest } = splitPinned([
      captain("d"),
      captain("b", 300),
      captain("a", 100),
      captain("c"),
      captain("e", 200),
    ]);
    expect(ids(pinned)).toEqual(["a", "e", "b"]);
    expect(ids(rest)).toEqual(["d", "c"]);
  });

  it("breaks a tie by thread id, wherever each came from", () => {
    expect(ids(splitPinned([captain("z", 5), captain("m", 5)]).pinned)).toEqual([
      "m",
      "z",
    ]);
  });

  it("lands a new pin after every existing one", () => {
    const before = ids(splitPinned([captain("a", 100), captain("b", 200)]).pinned);
    const after = ids(
      splitPinned([captain("c", 300), captain("a", 100), captain("b", 200)])
        .pinned,
    );
    expect(after).toEqual([...before, "c"]);
  });
});

describe("withPin", () => {
  const record: CaptainRecord = {
    threadId: "a",
    avatar: { style: "micah", seed: "a" },
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  it("removes the key when unpinning", () => {
    expect(withPin(withPin(record, 10), null)).toEqual(record);
    expect("pinnedAt" in withPin(withPin(record, 10), null)).toBe(false);
  });

  it("moves a pin to its new time", () => {
    expect(withPin(withPin(record, 10), 20).pinnedAt).toBe(20);
  });
});

describe("parseStoredCaptain", () => {
  it("keeps a stored pin", () => {
    const stored = {
      threadId: "a",
      avatar: { style: "emoji", seed: "a", emoji: "🧭" },
      createdAt: "2026-01-01T00:00:00.000Z",
      pinnedAt: 1_767_225_600_000,
    };
    expect(parseStoredCaptain(stored)).toEqual(stored);
  });

  it("reads a record stored before pins as unpinned", () => {
    expect(
      parseStoredCaptain({
        threadId: "a",
        avatar: { style: "micah", seed: "a" },
        createdAt: "2026-01-01T00:00:00.000Z",
      })?.pinnedAt,
    ).toBeUndefined();
  });
});
