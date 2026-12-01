import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { describe, expect, it } from "vitest";
import { planPlacement, type PlacementList } from "../lib/captain-placement";
import type { CaptainEntry } from "../lib/model";

const captain = (id: string) =>
  ({ thread: { id } as PluginSidebarThread }) as CaptainEntry;

const lists: PlacementList[] = [
  { folderId: null, entries: [captain("a"), captain("b")] },
  { folderId: "x", entries: [captain("c"), captain("d"), captain("e")] },
];

describe("planPlacement", () => {
  it("reorders inside a list", () => {
    expect(
      planPlacement(lists, "c", { folderId: "x", beforeThreadId: "e" }),
    ).toEqual({ moves: false, reorders: true });
    expect(
      planPlacement(lists, "c", { folderId: "x", beforeThreadId: null }),
    ).toEqual({ moves: false, reorders: true });
  });

  it("does nothing for a drop where the captain already is", () => {
    for (const beforeThreadId of ["c", "d"])
      expect(
        planPlacement(lists, "c", { folderId: "x", beforeThreadId }),
      ).toBeNull();
    expect(
      planPlacement(lists, "e", { folderId: "x", beforeThreadId: null }),
    ).toBeNull();
  });

  it("moves a captain into another list and places it there", () => {
    expect(
      planPlacement(lists, "a", { folderId: "x", beforeThreadId: "d" }),
    ).toEqual({ moves: true, reorders: true });
    expect(
      planPlacement(lists, "c", { folderId: null, beforeThreadId: null }),
    ).toEqual({ moves: true, reorders: true });
  });

  it("ignores a captain no list shows", () => {
    expect(
      planPlacement(lists, "z", { folderId: "x", beforeThreadId: null }),
    ).toBeNull();
  });
});
