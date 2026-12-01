import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { describe, expect, it } from "vitest";
import {
  addFolder,
  foldersInView,
  groupByFolder,
  parseStoredFolders,
  removeFolder,
  updateFolder,
  withFolder,
  withoutFolder,
  type CaptainFolder,
} from "../lib/captain-folders";
import { parseStoredCaptain, type CaptainRecord } from "../lib/captains";
import type { CaptainEntry } from "../lib/model";

const folder = (id: string, collapsed = false): CaptainFolder => ({
  id,
  name: id.toUpperCase(),
  collapsed,
});

const captain = (id: string, folderId?: string): CaptainEntry =>
  ({
    thread: { id } as PluginSidebarThread,
    record: {
      threadId: id,
      avatar: { style: "micah", seed: id },
      createdAt: "2026-01-01T00:00:00.000Z",
      ...(folderId === undefined ? {} : { folderId }),
    },
  }) as CaptainEntry;

const ids = (entries: readonly CaptainEntry[]) =>
  entries.map((entry) => entry.thread.id);

describe("groupByFolder", () => {
  it("lists groups in folder order and captains in incoming order", () => {
    const { ungrouped, groups } = groupByFolder(
      [captain("a", "y"), captain("b"), captain("c", "x"), captain("d", "y")],
      [folder("x"), folder("y")],
    );
    expect(ids(ungrouped)).toEqual(["b"]);
    expect(groups.map((group) => group.folder.id)).toEqual(["x", "y"]);
    expect(groups.map((group) => ids(group.captains))).toEqual([
      ["c"],
      ["a", "d"],
    ]);
  });

  it("reads a captain in a folder that does not exist as ungrouped", () => {
    const { ungrouped, groups } = groupByFolder(
      [captain("a", "gone"), captain("b", "x")],
      [folder("x")],
    );
    expect(ids(ungrouped)).toEqual(["a"]);
    expect(ids(groups[0]!.captains)).toEqual(["b"]);
  });

  it("keeps a folder with no captains", () => {
    const { groups } = groupByFolder([captain("a")], [folder("x")]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.captains).toEqual([]);
  });
});

describe("foldersInView", () => {
  const inView = [captain("a", "x"), captain("b", "y")];
  const { groups } = groupByFolder([captain("b", "y")], [
    folder("x"),
    folder("y"),
    folder("z"),
  ]);

  it("keeps every folder, empty ones too, when every project shows", () => {
    expect(
      foldersInView(groups, inView, true).map((view) => [
        view.folder.id,
        view.empty,
      ]),
    ).toEqual([
      ["x", false],
      ["y", false],
      ["z", true],
    ]);
  });

  it("keeps only folders with a captain in view once a project is picked, a pinned one counting", () => {
    expect(
      foldersInView(groups, inView, false).map((view) => view.folder.id),
    ).toEqual(["x", "y"]);
  });
});

describe("withFolder", () => {
  const record: CaptainRecord = {
    threadId: "a",
    avatar: { style: "micah", seed: "a" },
    createdAt: "2026-01-01T00:00:00.000Z",
  };

  it("removes the key when ungrouping", () => {
    const grouped = withFolder(record, "x");
    expect(grouped.folderId).toBe("x");
    expect(withFolder(grouped, null)).toEqual(record);
    expect("folderId" in withFolder(grouped, null)).toBe(false);
  });

  it("moves a captain to another folder", () => {
    expect(withFolder(withFolder(record, "x"), "y").folderId).toBe("y");
  });

  it("leaves a pin alone", () => {
    expect(withFolder({ ...record, pinnedAt: 5 }, "x").pinnedAt).toBe(5);
  });
});

describe("withoutFolder", () => {
  it("ungroups only the members of the deleted folder", () => {
    const records = [captain("a", "x"), captain("b", "y"), captain("c")].map(
      (entry) => entry.record,
    );
    expect(withoutFolder(records, "x").map((record) => record.folderId)).toEqual(
      [undefined, "y", undefined],
    );
  });
});

describe("folder list edits", () => {
  it("appends a new folder and ignores a second create of the same id", () => {
    const once = addFolder([folder("x")], folder("y"));
    expect(once.map((entry) => entry.id)).toEqual(["x", "y"]);
    expect(addFolder(once, { ...folder("y"), name: "Other" })).toEqual(once);
  });

  it("changes only the fields given, on the folder named", () => {
    const folders = [folder("x"), folder("y")];
    expect(updateFolder(folders, "y", { collapsed: true })).toEqual([
      folder("x"),
      folder("y", true),
    ]);
    expect(updateFolder(folders, "x", { name: "Renamed" })[0]).toEqual({
      id: "x",
      name: "Renamed",
      collapsed: false,
    });
  });

  it("deletes a folder, and again without error", () => {
    const left = removeFolder([folder("x"), folder("y")], "x");
    expect(left.map((entry) => entry.id)).toEqual(["y"]);
    expect(removeFolder(left, "x")).toEqual(left);
  });
});

describe("parseStoredFolders", () => {
  it("skips an entry it cannot read and keeps the rest in order", () => {
    expect(
      parseStoredFolders([
        folder("x"),
        { id: "bad", name: "   ", collapsed: false },
        { id: "worse" },
        folder("y"),
      ]).map((entry) => entry.id),
    ).toEqual(["x", "y"]);
  });

  it("reads anything that is not a list as no folders", () => {
    expect(parseStoredFolders(undefined)).toEqual([]);
    expect(parseStoredFolders({ x: 1 })).toEqual([]);
  });
});

describe("parseStoredCaptain", () => {
  it("keeps a stored folder id", () => {
    const stored = {
      threadId: "a",
      avatar: { style: "micah", seed: "a" },
      createdAt: "2026-01-01T00:00:00.000Z",
      folderId: "x",
    };
    expect(parseStoredCaptain(stored)).toEqual(stored);
  });
});
