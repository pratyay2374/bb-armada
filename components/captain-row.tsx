import type { PluginThreadActionsInlineItem } from "@get-bb/plugin-sdk/app";
import type { ReactNode } from "react";

import { useProviderTooltip } from "@/hooks/use-provider-tooltip";
import type { CaptainCounts, CaptainEntry } from "@/lib/model";
import { STATUS } from "@/lib/status";
import { FOCUS_RING, HOVER_FADE } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { Age } from "./age";
import { CaptainTile } from "./captain-tile";
import { EASE_OUT } from "./disclosure";
import { Icon } from "./ui/icon";
import { WorkingGlyph } from "./status-mark";
import { ThreadLink, type OpenThread } from "./thread-link";

const isIdle = (counts: CaptainCounts) =>
  counts.working === 0 && counts.needsYou === 0 && counts.failed === 0;

export function Summary({ counts }: { counts: CaptainCounts }) {
  if (isIdle(counts))
    return <span className="text-muted-foreground">Idle</span>;
  return (
    <>
      {counts.working > 0 ? (
        <span className={STATUS.working.tone}>{counts.working} working</span>
      ) : null}
      {counts.needsYou > 0 ? (
        <span className={STATUS["needs-you"].tone}>
          {counts.needsYou} needs you
        </span>
      ) : null}
      {counts.failed > 0 ? (
        <span className={STATUS.failed.tone}>{counts.failed} failed</span>
      ) : null}
    </>
  );
}

/**
 * A captain in the deck: avatar, then its name and time over a one-line
 * summary of its tree or its last message, with the grid while working.
 * The reorder handle takes the time's place on hover, so it never covers text.
 */
export function CaptainRow({
  entry,
  preview,
  active,
  inline,
  onOpen,
  reorderHandle,
  fold,
}: {
  entry: CaptainEntry;
  /** The captain's latest assistant message as one line, once read. */
  preview: string | undefined;
  active: boolean;
  inline: readonly PluginThreadActionsInlineItem[];
  onOpen: OpenThread;
  reorderHandle: ReactNode;
  /** Set while the captain has active workers, which fold under its row. */
  fold: { open: boolean; onToggle: () => void } | null;
}) {
  const tooltip = useProviderTooltip(entry.thread.providerId);
  return (
    <ThreadLink
      thread={entry.thread}
      active={active}
      inline={inline}
      onOpen={onOpen}
      className="flex h-[52px] items-center gap-2.5 px-2.5"
      titleClassName={cn("font-medium", fold !== null && "flex-initial")}
      tooltip={tooltip}
    >
      {({ title, shortcut }) => (
        <>
          <CaptainTile
            avatar={entry.record.avatar}
            name={entry.thread.displayTitle}
            projectId={entry.thread.projectId}
            providerId={entry.thread.providerId}
            className="pointer-events-none relative"
          />
          <span className="pointer-events-none relative flex min-w-0 flex-1 flex-col justify-center gap-0.5">
            <span className="flex h-5 items-center gap-2">
              <span className="flex min-w-0 flex-1 items-center gap-1">
                {title}
                {fold === null ? null : (
                  <button
                    type="button"
                    aria-expanded={fold.open}
                    aria-label={`${fold.open ? "Hide" : "Show"} active workers`}
                    title={`${fold.open ? "Hide" : "Show"} active workers`}
                    className={cn(
                      "pointer-events-auto relative grid size-3 shrink-0 cursor-pointer place-items-center rounded text-foreground/35 transition-colors group-hover/row:text-foreground/50 before:absolute before:-inset-1.5 hover:text-foreground/75",
                      HOVER_FADE,
                      FOCUS_RING,
                    )}
                    onClick={fold.onToggle}
                  >
                    <Icon
                      name="ChevronRight"
                      aria-hidden
                      className={cn(
                        "size-2.5 transition-transform motion-reduce:transition-none [&_*]:[stroke-width:1.5]",
                        EASE_OUT,
                        fold.open && "rotate-90",
                      )}
                    />
                  </button>
                )}
              </span>
              <span className="group/trailing relative flex min-w-5 shrink-0 items-center justify-end">
                <span
                  className={cn(
                    "flex items-center transition-opacity group-hover/row:opacity-0 group-focus-within/trailing:opacity-0",
                    HOVER_FADE,
                  )}
                >
                  {shortcut ?? <Age at={entry.lastActivityAt} />}
                </span>
                {reorderHandle}
              </span>
            </span>
            <span className="flex h-4 items-center gap-1.5">
              <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap text-xs text-muted-foreground">
                {isIdle(entry.counts) ? (
                  <span className="truncate">{preview ?? "Idle"}</span>
                ) : (
                  <Summary counts={entry.counts} />
                )}
              </span>
              <WorkingGlyph status={entry.status} />
            </span>
          </span>
        </>
      )}
    </ThreadLink>
  );
}
