import { useState } from "react";
import type { PluginThreadActionsInlineItem } from "@get-bb/plugin-sdk/app";

import { useProviderTooltip } from "@/hooks/use-provider-tooltip";
import type { CaptainEntry } from "@/lib/model";
import { STATUS } from "@/lib/status";
import { cn } from "@/lib/utils";
import { CaptainTile } from "./captain-tile";
import { WorkingGlyph } from "./status-mark";
import { ThreadLink, type OpenThread } from "./thread-link";

/** A tile mounted this soon after its pin is one the user just made, not a page load. */
const JUST_PINNED_MS = 1000;

/** The dot's colour: the status that needs the user, else unread, else no dot. */
function attentionDot(entry: CaptainEntry): string | null {
  if (entry.status === "needs-you" || entry.status === "failed")
    return cn("bg-current", STATUS[entry.status].tone);
  return entry.thread.isUnread ? "bg-primary" : null;
}

function PinnedCaptain({
  entry,
  active,
  inline,
  onOpen,
}: {
  entry: CaptainEntry;
  active: boolean;
  inline: readonly PluginThreadActionsInlineItem[];
  onOpen: OpenThread;
}) {
  const tooltip = useProviderTooltip(entry.thread.providerId);
  const dot = attentionDot(entry);
  const [justPinned] = useState(
    () => Date.now() - (entry.thread.pinnedAt ?? 0) < JUST_PINNED_MS,
  );
  return (
    <li
      className={cn(
        "list-none",
        justPinned &&
          "transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none starting:scale-95 starting:opacity-0",
      )}
    >
      <ThreadLink
        thread={entry.thread}
        active={active}
        inline={inline}
        onOpen={onOpen}
        className="flex w-[72px] flex-col items-center gap-1 rounded-xl p-1.5 transition-[background-color,scale] duration-[120ms,160ms] active:scale-[0.97]"
        titleClassName={cn(
          "text-center text-xs",
          active || entry.thread.isUnread
            ? "text-foreground"
            : "text-muted-foreground",
        )}
        tooltip={tooltip}
      >
        {({ title }) => (
          <>
            <span className="pointer-events-none relative">
              <CaptainTile
                size="pin"
                avatar={entry.record.avatar}
                name={entry.thread.displayTitle}
                projectId={entry.thread.projectId}
                providerId={entry.thread.providerId}
              />
              {dot === null ? null : (
                <span
                  className={cn(
                    "absolute -top-0.5 -right-0.5 size-[9px] rounded-full ring-2 ring-sidebar",
                    dot,
                  )}
                />
              )}
              {entry.status === "working" ? (
                <span className="absolute -bottom-1 -left-1 grid place-items-center rounded-md bg-sidebar p-0.5">
                  <WorkingGlyph status={entry.status} />
                </span>
              ) : null}
            </span>
            <span className="pointer-events-none relative flex w-full min-w-0">
              {title}
            </span>
          </>
        )}
      </ThreadLink>
    </li>
  );
}

export function PinnedCaptains({
  captains,
  activeThreadId,
  itemsOf,
  onOpen,
}: {
  captains: readonly CaptainEntry[];
  activeThreadId: string | null;
  itemsOf: (entry: CaptainEntry) => readonly PluginThreadActionsInlineItem[];
  onOpen: OpenThread;
}) {
  return (
    <ul
      aria-label="Pinned captains"
      className="m-0 mb-1 flex flex-wrap gap-0.5 px-0.5 py-0"
    >
      {captains.map((entry) => (
        <PinnedCaptain
          key={entry.thread.id}
          entry={entry}
          active={entry.thread.id === activeThreadId}
          inline={itemsOf(entry)}
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
}
