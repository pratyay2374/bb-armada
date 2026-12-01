import {
  experimental_useRpcMutation,
  type PluginSidebarProject,
} from "@get-bb/plugin-sdk/app";
import { useMemo, useState } from "react";

import { Icon } from "@/components/ui/icon";
import { useCaptainFolders } from "@/hooks/use-captain-folders";
import { useCaptainPreviews } from "@/hooks/use-captain-previews";
import { useCaptainReorder } from "@/hooks/use-captain-reorder";
import type { CaptainsRead } from "@/hooks/use-captains";
import { useFolderActions } from "@/hooks/use-folder-actions";
import { useRunStarts } from "@/hooks/use-run-starts";
import { useStoredState } from "@/hooks/use-stored-state";
import {
  ALL_CAPTAINS,
  filterCaptains,
  parseCaptainFilter,
  resolveCaptainFilter,
} from "@/lib/captain-filter";
import {
  foldersInView,
  groupByFolder,
  type CaptainFolder,
} from "@/lib/captain-folders";
import type { PlacementList } from "@/lib/captain-placement";
import { splitPinned, withPin } from "@/lib/captain-pins";
import type { CaptainEntry, ThreadEntry } from "@/lib/model";
import { parseBooleanMap } from "@/lib/storage";
import { rpcContract } from "@/lib/rpc";
import { HEADER_ACTION } from "@/lib/styles";
import { toastFailure } from "@/lib/toast";
import type { CaptainDialogState } from "./captain-dialog";
import { CaptainFilters } from "./captain-filters";
import {
  CaptainFolderHeading,
  EmptyFolderNote,
} from "./captain-folder-heading";
import { Collapse } from "./collapse";
import { CaptainRows, type CaptainRowsShared } from "./captain-rows";
import type { Choice } from "./choice-list";
import { Dropdown } from "./dropdown";
import { captainItems } from "./menu-items";
import { PinnedCaptains } from "./pinned-captains";
import { Note, SectionHeader } from "./section";
import type { OpenThread } from "./thread-link";

const NO_FOLDERS: readonly CaptainFolder[] = [];

const NEW_CHOICES: readonly Choice<"captain" | "folder">[] = [
  { id: "captain", label: "New captain", icon: "Plus" },
  { id: "folder", label: "New folder", icon: "FolderPlus" },
];

const isActiveWorker = (entry: ThreadEntry) =>
  entry.captain !== null &&
  (entry.status === "working" || entry.status === "needs-you");

/**
 * Pinned captains as tiles, every other captain one row each, with its active
 * workers folded under it. Rows with no folder come first, then each folder
 * as a quiet heading over its rows.
 */
export function CaptainsSection({
  status,
  captains: allCaptains,
  threads,
  projects,
  activeThreadId,
  onOpen,
  onDialog,
}: {
  status: CaptainsRead["status"];
  captains: readonly CaptainEntry[];
  /** Every active thread, of which a captain's working and waiting workers nest under it. */
  threads: readonly ThreadEntry[];
  projects: readonly PluginSidebarProject[];
  activeThreadId: string | null;
  onOpen: OpenThread;
  onDialog: (state: CaptainDialogState) => void;
}) {
  const [storedFilter, setFilter] = useStoredState(
    "armada/captain-filter",
    parseCaptainFilter,
    ALL_CAPTAINS,
  );
  const filter = resolveCaptainFilter(allCaptains, storedFilter);
  const captains = filterCaptains(allCaptains, filter);
  const { pinned, rest } = splitPinned(captains);
  const foldersRead = useCaptainFolders();
  const folders =
    foldersRead.status === "ready" ? foldersRead.folders : NO_FOLDERS;
  const folderActions = useFolderActions();
  const [renaming, setRenaming] = useState<string | null>(null);
  const { ungrouped, groups } = groupByFolder(rest, folders);
  const views = foldersInView(groups, captains, filter.length === 0);
  const lists: PlacementList[] = [
    { folderId: null, entries: ungrouped },
    ...views.map(({ folder, captains: entries }) => ({
      folderId: folder.id,
      entries,
    })),
  ];
  const loading = status === "loading" || foldersRead.status === "loading";
  const previews = useCaptainPreviews(rest.map((entry) => entry.thread));
  const activeWorkers = useMemo(
    () => threads.filter(isActiveWorker),
    [threads],
  );
  const runStarts = useRunStarts(activeWorkers);
  const workersOf = useMemo(() => {
    const byCaptain = new Map<string, ThreadEntry[]>();
    for (const entry of activeWorkers) {
      const id = entry.captain!.threadId;
      byCaptain.set(id, [...(byCaptain.get(id) ?? []), entry]);
    }
    return byCaptain;
  }, [activeWorkers]);
  const [folds, setFolds] = useStoredState(
    "armada/captain-workers",
    parseBooleanMap,
    {},
  );
  const remove = experimental_useRpcMutation({
    contract: rpcContract,
    method: "captains_remove",
    optimistic: ({ threadId }, cache) => {
      cache.update("captains_list", null, (current) =>
        current.filter((record) => record.threadId !== threadId),
      );
      cache.update("parks_list", null, (current) =>
        current.filter((park) => park.threadId !== threadId),
      );
    },
  });
  const pin = experimental_useRpcMutation({
    contract: rpcContract,
    method: "captains_pin",
    optimistic: ({ threadId, pinnedAt }, cache) => {
      cache.update("captains_list", null, (current) =>
        current.map((record) =>
          record.threadId === threadId ? withPin(record, pinnedAt) : record,
        ),
      );
    },
  });
  const reorder = useCaptainReorder(lists, folderActions, rest);
  /** From the header, a new folder holds no captain yet, so a project filter would hide it. */
  const startFolder = (withThreadId?: string) => {
    if (withThreadId === undefined && filter.length > 0)
      setFilter(ALL_CAPTAINS);
    setRenaming(folderActions.create({ with: withThreadId }));
  };

  const itemsOf = (entry: CaptainEntry) =>
    captainItems({
      pinned: entry.record.pinnedAt !== undefined,
      folders,
      currentFolderId: entry.record.folderId ?? null,
      moveToFolder: (folderId) =>
        folderActions.moveCaptain(entry.thread.id, folderId),
      moveToNewFolder: () => startFolder(entry.thread.id),
      togglePin: () =>
        pin
          .mutate({
            threadId: entry.thread.id,
            pinnedAt: entry.record.pinnedAt === undefined ? Date.now() : null,
          })
          .catch((cause: unknown) =>
            toastFailure("Could not pin the captain", cause),
          ),
      edit: () =>
        onDialog({
          kind: "edit",
          thread: entry.thread,
          record: entry.record,
        }),
      remove: () =>
        remove
          .mutate({ threadId: entry.thread.id })
          .catch((cause: unknown) =>
            toastFailure("Could not remove the captain", cause),
          ),
    });

  const shared: CaptainRowsShared = {
    activeThreadId,
    previews,
    workersOf,
    runStarts,
    folds,
    onFold: (threadId, open) => setFolds({ ...folds, [threadId]: open }),
    itemsOf,
    onOpen,
    reorder,
  };
  const over = reorder.drag?.over;
  const overFolderId =
    over != null && "folderId" in over ? over.folderId : null;

  return (
    <section className="flex min-w-0 flex-col gap-1">
      <CaptainFilters
        captains={allCaptains}
        projects={projects}
        value={filter}
        onChange={(next) => {
          reorder.keyboardHandle.current = null;
          reorder.setDrag(null);
          setFilter(resolveCaptainFilter(allCaptains, next));
        }}
      />
      <SectionHeader
        title="Captains"
        count={status === "ready" ? captains.length : undefined}
        actions={
          <Dropdown
            label="Add"
            triggerLabel="New captain or folder"
            choices={NEW_CHOICES}
            isSelected={() => false}
            onPick={(id) =>
              id === "captain" ? onDialog({ kind: "create" }) : startFolder()
            }
            align="end"
            chevron={false}
            triggerClassName={HEADER_ACTION}
            panelClassName="w-40"
          >
            <Icon name="Plus" className="size-4" />
          </Dropdown>
        }
      />
      <div>
        {pinned.length === 0 ? null : (
          <PinnedCaptains
            captains={pinned}
            activeThreadId={activeThreadId}
            itemsOf={itemsOf}
            onOpen={onOpen}
          />
        )}
        {loading ? (
          <Note>Loading captains…</Note>
        ) : status === "error" ? (
          <Note>Could not load captains</Note>
        ) : (
          <>
            {captains.length === 0 ? (
              <Note>
                {allCaptains.length === 0
                  ? "Start a captain to run a project from one chat."
                  : "No captains in this project."}
              </Note>
            ) : null}
            {ungrouped.length === 0 ? null : (
              <CaptainRows
                entries={ungrouped}
                folderId={null}
                label="Captains"
                shared={shared}
              />
            )}
            {views.map(({ folder, captains: members, empty }) => (
              <div key={folder.id} className="flex flex-col pt-1.5">
                <CaptainFolderHeading
                  folder={folder}
                  count={members.length}
                  renaming={renaming === folder.id}
                  dropping={overFolderId === folder.id}
                  onToggle={() =>
                    folderActions.setCollapsed(folder.id, !folder.collapsed)
                  }
                  onStartRename={() => setRenaming(folder.id)}
                  onRename={(name) => folderActions.rename(folder.id, name)}
                  onStopRename={() => setRenaming(null)}
                  onDelete={() => folderActions.remove(folder.id)}
                  onDragOver={(event) => {
                    const { drag } = reorder;
                    if (drag === null) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    reorder.setDrag({
                      threadId: drag.threadId,
                      over: { folderId: folder.id },
                    });
                  }}
                  onDrop={(event) => {
                    const { drag } = reorder;
                    if (drag === null) return;
                    event.preventDefault();
                    reorder.place(drag.threadId, folder.id, null);
                    reorder.setDrag(null);
                  }}
                />
                <Collapse open={!folder.collapsed}>
                  {members.length > 0 ? (
                    <CaptainRows
                      entries={members}
                      folderId={folder.id}
                      label={folder.name}
                      shared={shared}
                    />
                  ) : empty ? (
                    <EmptyFolderNote />
                  ) : null}
                </Collapse>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
