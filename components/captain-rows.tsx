import type { PluginThreadActionsInlineItem } from "@get-bb/plugin-sdk/app";
import type { DragEvent } from "react";

import type { CaptainReorder } from "@/hooks/use-captain-reorder";
import type { CaptainEntry, ThreadEntry } from "@/lib/model";
import type { RunStart } from "@/lib/run-start";
import { FOCUS_RING, HOVER_FADE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { CaptainRow } from "./captain-row";
import { CaptainWorkers } from "./captain-workers";
import { Icon } from "./ui/icon";
import type { OpenThread } from "./thread-link";

/** What every list of captain rows draws from, however many lists are on screen. */
export type CaptainRowsShared = {
  activeThreadId: string | null;
  previews: ReadonlyMap<string, string>;
  workersOf: ReadonlyMap<string, readonly ThreadEntry[]>;
  runStarts: ReadonlyMap<string, RunStart>;
  folds: Readonly<Record<string, boolean>>;
  onFold: (threadId: string, open: boolean) => void;
  itemsOf: (entry: CaptainEntry) => readonly PluginThreadActionsInlineItem[];
  onOpen: OpenThread;
  reorder: CaptainReorder;
};

const isAfter = (event: DragEvent<HTMLLIElement>) => {
  const row = event.currentTarget.firstElementChild ?? event.currentTarget;
  const rect = row.getBoundingClientRect();
  return event.clientY >= rect.top + rect.height / 2;
};

/** One folder's captains, or the ungrouped ones when `folderId` is null, a row each. */
export function CaptainRows({
  entries,
  folderId,
  label,
  shared,
}: {
  entries: readonly CaptainEntry[];
  folderId: string | null;
  label: string;
  shared: CaptainRowsShared;
}) {
  const { reorder } = shared;
  const { drag } = reorder;
  const over = drag?.over && "threadId" in drag.over ? drag.over : null;
  return (
    <ul aria-label={label} className="m-0 flex flex-col gap-px p-0">
      {entries.map((entry, index) => {
        const id = entry.thread.id;
        const workers = shared.workersOf.get(id) ?? [];
        const open =
          shared.folds[id] ??
          workers.some((worker) => worker.status === "working");
        return (
          <li
            key={id}
            className={cn(
              "relative list-none",
              drag?.threadId === id && "opacity-40",
              over?.threadId === id &&
                "after:pointer-events-none after:absolute after:inset-x-2 after:z-10 after:h-0.5 after:rounded after:bg-primary",
              over?.threadId === id &&
                (over.after ? "after:bottom-0" : "after:top-0"),
            )}
            onDragOver={(event) => {
              if (drag === null) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              reorder.setDrag({
                threadId: drag.threadId,
                over:
                  id === drag.threadId
                    ? null
                    : { threadId: id, after: isAfter(event) },
              });
            }}
            onDrop={(event) => {
              if (drag === null) return;
              event.preventDefault();
              reorder.place(
                drag.threadId,
                folderId,
                isAfter(event) ? (entries[index + 1]?.thread.id ?? null) : id,
              );
              reorder.setDrag(null);
            }}
          >
            <CaptainRow
              entry={entry}
              active={id === shared.activeThreadId}
              preview={shared.previews.get(id)}
              inline={shared.itemsOf(entry)}
              onOpen={shared.onOpen}
              fold={
                workers.length === 0
                  ? null
                  : { open, onToggle: () => shared.onFold(id, !open) }
              }
              reorderHandle={
                <button
                  type="button"
                  aria-label={`Reorder ${entry.thread.displayTitle}`}
                  title="Drag to reorder. Use Arrow Up or Arrow Down to move."
                  draggable={!reorder.pending}
                  aria-disabled={reorder.pending}
                  className={cn(
                    "pointer-events-auto absolute inset-y-0 right-0 flex w-5 cursor-grab items-center justify-center rounded text-muted-foreground opacity-0 transition-[opacity,color] group-hover/row:opacity-100 hover:text-foreground focus-visible:opacity-100 active:cursor-grabbing aria-disabled:cursor-default",
                    HOVER_FADE,
                    FOCUS_RING,
                  )}
                  onDragStart={(event) => {
                    if (reorder.pending) {
                      event.preventDefault();
                      return;
                    }
                    reorder.keyboardHandle.current = null;
                    event.stopPropagation();
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", id);
                    reorder.setDrag({ threadId: id, over: null });
                  }}
                  onDragEnd={() => reorder.setDrag(null)}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                      return;
                    event.preventDefault();
                    event.stopPropagation();
                    if (reorder.pending) return;
                    if (event.key === "ArrowUp" && index > 0) {
                      reorder.keyboardHandle.current = event.currentTarget;
                      reorder.place(
                        id,
                        folderId,
                        entries[index - 1]?.thread.id ?? null,
                      );
                    }
                    if (
                      event.key === "ArrowDown" &&
                      index < entries.length - 1
                    ) {
                      reorder.keyboardHandle.current = event.currentTarget;
                      reorder.place(
                        id,
                        folderId,
                        entries[index + 2]?.thread.id ?? null,
                      );
                    }
                  }}
                >
                  <Icon name="DragDropVertical" className="size-3.5" />
                </button>
              }
            />
            {workers.length === 0 ? null : (
              <CaptainWorkers
                workers={workers}
                open={open}
                runStarts={shared.runStarts}
                activeThreadId={shared.activeThreadId}
                onOpen={shared.onOpen}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
