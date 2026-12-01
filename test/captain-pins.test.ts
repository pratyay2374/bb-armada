import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { describe, expect, it } from "vitest";
import { recordPins, splitPinned } from "../lib/captain-pins";
import { parseStoredCaptain } from "../lib/captains";
import type { CaptainEntry } from "../lib/model";

const captain = (id: string, pinnedAt: number | null = null): CaptainEntry =>
  ({
    thread: {
      id,
      isPinned: pinnedAt !== null,
      pinnedAt,
    } as PluginSidebarThread,
    record: {
      threadId: id,
      avatar: { style: "micah", seed: id },
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  }) as CaptainEntry;

const ids = (entries: readonly CaptainEntry[]) =>
  entries.map((entry) => entry.thread.id);

describe("splitPinned", () => {
  it("shows a captain whose thread bb has pinned, with nothing on its record", () => {
    const { pinned, rest } = splitPinned([captain("a"), captain("b", 100)]);
    expect(ids(pinned)).toEqual(["b"]);
    expect(ids(rest)).toEqual(["a"]);
  });

  it("pins each of two captains in one project on its own", () => {
    const claude = captain("cops-claude", 100);
    const codex = captain("cops-codex");
    expect(ids(splitPinned([claude, codex]).pinned)).toEqual(["cops-claude"]);
    expect(
      ids(splitPinned([claude, captain("cops-codex", 200)]).pinned),
    ).toEqual(["cops-claude", "cops-codex"]);
  });

  it("puts pins in pin order and keeps the rest in their incoming order", () => {
    const { pinned, rest } = splitPinned([
      captain("d"),
      captain("b", 300),
      captain("c"),
      captain("a", 100),
      captain("e", 200),
    ]);
    expect(ids(pinned)).toEqual(["a", "e", "b"]);
    expect(ids(rest)).toEqual(["d", "c"]);
  });

  it("orders pins made at the same time by id", () => {
    expect(ids(splitPinned([captain("z", 5), captain("m", 5)]).pinned)).toEqual(
      ["m", "z"],
    );
  });

  it("lands a new pin after every existing one", () => {
    const before = ids(
      splitPinned([captain("a", 100), captain("b", 200)]).pinned,
    );
    expect(
      ids(
        splitPinned([captain("c", 300), captain("a", 100), captain("b", 200)])
          .pinned,
      ),
    ).toEqual([...before, "c"]);
  });
});

describe("recordPins", () => {
  const stored = (threadId: string, pinnedAt?: number) => ({
    threadId,
    avatar: { style: "micah", seed: threadId },
    createdAt: "2026-01-01T00:00:00.000Z",
    ...(pinnedAt === undefined ? {} : { pinnedAt }),
  });

  it("finds the records that still hold a pin, oldest first", () => {
    expect(
      recordPins([stored("b", 200), stored("c"), stored("a", 100), null]),
    ).toEqual([
      { threadId: "a", pinnedAt: 100 },
      { threadId: "b", pinnedAt: 200 },
    ]);
  });

  it("is left with nothing once a record is read back without its pin", () => {
    expect(recordPins([parseStoredCaptain(stored("a", 100))])).toEqual([]);
  });
});
