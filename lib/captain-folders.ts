import { z } from "zod";

import { idSchema, type CaptainRecord } from "./captains";
import type { CaptainEntry } from "./model";

export const CAPTAIN_FOLDERS_KEY = "captain-folders";
export const NEW_FOLDER_NAME = "New folder";
export const FOLDER_NAME_MAX = 60;

export const folderNameSchema = z.string().trim().min(1).max(FOLDER_NAME_MAX);

export const captainFolderSchema = z.strictObject({
  id: idSchema,
  name: folderNameSchema,
  collapsed: z.boolean(),
});

export type CaptainFolder = z.infer<typeof captainFolderSchema>;

/** Unreadable entries are dropped, so one bad edit cannot hide every folder. */
export function parseStoredFolders(raw: unknown): CaptainFolder[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: unknown) => {
    const parsed = captainFolderSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** A create is idempotent: an id already stored keeps its folder as it is. */
export function addFolder(
  folders: readonly CaptainFolder[],
  folder: CaptainFolder,
): CaptainFolder[] {
  return folders.some(({ id }) => id === folder.id)
    ? [...folders]
    : [...folders, folder];
}

export function updateFolder(
  folders: readonly CaptainFolder[],
  id: string,
  change: { name?: string; collapsed?: boolean },
): CaptainFolder[] {
  return folders.map((folder) =>
    folder.id === id
      ? {
          ...folder,
          ...(change.name === undefined ? {} : { name: change.name }),
          ...(change.collapsed === undefined
            ? {}
            : { collapsed: change.collapsed }),
        }
      : folder,
  );
}

export function removeFolder(
  folders: readonly CaptainFolder[],
  id: string,
): CaptainFolder[] {
  return folders.filter((folder) => folder.id !== id);
}

export function withFolder(
  record: CaptainRecord,
  folderId: string | null,
): CaptainRecord {
  const { folderId: _, ...ungrouped } = record;
  return folderId === null ? ungrouped : { ...ungrouped, folderId };
}

/** Deleting a folder frees its members, so no captain is lost with it. */
export function withoutFolder(
  records: readonly CaptainRecord[],
  folderId: string,
): CaptainRecord[] {
  return records.map((record) =>
    record.folderId === folderId ? withFolder(record, null) : record,
  );
}

export type FolderGroup = {
  folder: CaptainFolder;
  captains: CaptainEntry[];
};

/**
 * Captains by folder, folders in their stored order and captains in their
 * incoming order. A folder id that names no folder reads as ungrouped.
 */
export function groupByFolder(
  captains: readonly CaptainEntry[],
  folders: readonly CaptainFolder[],
): { ungrouped: CaptainEntry[]; groups: FolderGroup[] } {
  const byId = new Map<string, FolderGroup>();
  for (const folder of folders)
    if (!byId.has(folder.id)) byId.set(folder.id, { folder, captains: [] });
  const ungrouped: CaptainEntry[] = [];
  for (const entry of captains) {
    const { folderId } = entry.record;
    const group = folderId === undefined ? undefined : byId.get(folderId);
    (group?.captains ?? ungrouped).push(entry);
  }
  return { ungrouped, groups: [...byId.values()] };
}

export type FolderView = FolderGroup & {
  /** No captain of any kind, pinned or not, is in it within the filter. */
  empty: boolean;
};

/**
 * Folders are global, so with every project showing all of them stay, empty
 * ones too. With a project picked only folders holding one of its captains
 * stay, pinned ones counting; `inView` is every captain the filter keeps.
 */
export function foldersInView(
  groups: readonly FolderGroup[],
  inView: readonly CaptainEntry[],
  allProjects: boolean,
): FolderView[] {
  const used = new Set(inView.map((entry) => entry.record.folderId));
  return groups
    .map((group) => ({ ...group, empty: !used.has(group.folder.id) }))
    .filter((view) => allProjects || !view.empty);
}
