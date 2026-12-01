import type { DragEvent } from "react";

import { FOLDER_NAME_MAX, type CaptainFolder } from "@/lib/captain-folders";
import { FOCUS_RING, HOVER_FADE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { Choice } from "./choice-list";
import { Disclosure } from "./disclosure";
import { Dropdown } from "./dropdown";
import { NameInput } from "./rename-input";
import { Icon } from "./ui/icon";

type FolderAction = "rename" | "delete";

const ACTIONS: readonly Choice<FolderAction>[] = [
  { id: "rename", label: "Rename", icon: "Edit" },
  { id: "delete", label: "Delete folder", icon: "Trash2" },
];

/**
 * A folder's quiet label: chevron, name and count open and close it, and its
 * menu has a slot of its own so it never sits over the text. A dragged captain
 * dropped on it joins the folder.
 */
export function CaptainFolderHeading({
  folder,
  count,
  renaming,
  dropping,
  onToggle,
  onStartRename,
  onRename,
  onStopRename,
  onDelete,
  onDragOver,
  onDrop,
}: {
  folder: CaptainFolder;
  /** The captains in its list: unpinned members within the project filter. */
  count: number;
  renaming: boolean;
  /** A dragged captain is over it. */
  dropping: boolean;
  onToggle: () => void;
  onStartRename: () => void;
  onRename: (name: string) => void;
  onStopRename: () => void;
  onDelete: () => void;
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
}) {
  return (
    <div
      className={cn(
        "group/folder relative flex h-6 items-center rounded-md pr-1 pl-2 transition-[background-color]",
        HOVER_FADE,
        dropping && "bg-sidebar-accent",
      )}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {renaming ? (
        <NameInput
          initial={folder.name}
          label="Folder name"
          maxLength={FOLDER_NAME_MAX}
          onSave={onRename}
          onDone={onStopRename}
          className="h-5 py-0 text-xs"
        />
      ) : (
        <button
          type="button"
          aria-expanded={!folder.collapsed}
          aria-label={`${folder.name}, ${count} ${count === 1 ? "captain" : "captains"}`}
          onClick={onToggle}
          className={cn(
            "flex h-full min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left",
            FOCUS_RING,
          )}
        >
          <Disclosure open={!folder.collapsed} />
          <span
            className={cn(
              "min-w-0 truncate text-[12px] font-medium text-muted-foreground transition-colors group-hover/folder:text-foreground",
              HOVER_FADE,
            )}
          >
            {folder.name}
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 text-2xs tabular-nums text-muted-foreground/50"
          >
            {count}
          </span>
        </button>
      )}
      {renaming ? (
        <span className="size-5 shrink-0" />
      ) : (
        <Dropdown
          label={`${folder.name} actions`}
          triggerLabel={`${folder.name} actions`}
          choices={ACTIONS}
          isSelected={() => false}
          onPick={(action) =>
            action === "rename" ? onStartRename() : onDelete()
          }
          align="end"
          chevron={false}
          triggerClassName={cn(
            "grid size-5 shrink-0 cursor-pointer place-items-center rounded text-muted-foreground opacity-0 transition-[opacity,color] hover:text-foreground group-focus-within/folder:opacity-100 group-hover/folder:opacity-100 aria-expanded:opacity-100",
            HOVER_FADE,
            FOCUS_RING,
          )}
          panelClassName="w-36"
        >
          <Icon name="MoreHorizontal" className="size-3.5" />
        </Dropdown>
      )}
    </div>
  );
}

export function EmptyFolderNote() {
  return (
    <p className="m-0 h-6 pl-[26px] text-2xs leading-6 text-muted-foreground/60">
      Empty
    </p>
  );
}
