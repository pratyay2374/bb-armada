import type { EmojiBackground } from "./captains";

export const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * One timing for every hover change in a row, so its fill, text and controls
 * arrive together. It eases out: a slow start reads as lag under the pointer.
 */
export const HOVER_FADE =
  "duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

const ROW_HOVER = "hover:bg-sidebar-accent/60";

/** A clickable row in the side panel, on the panel's accent, not the sidebar's. */
export const PANEL_ROW = `flex w-full cursor-pointer rounded-md text-left hover:bg-accent/60 ${FOCUS_RING}`;

export const rowFill = (active: boolean): string =>
  active ? "bg-sidebar-accent" : ROW_HOVER;

/**
 * A thread row's fill, as an opaque colour in `--row-fill` so its hover
 * actions can fade into the row exactly. At rest it is the sidebar's own
 * colour and is not painted; hovered, or with its menu open, it is lit.
 */
export const threadRowFill = (active: boolean): string =>
  active
    ? "bg-(--row-fill) [--row-fill:var(--sidebar-accent)]"
    : "[--row-fill:var(--sidebar)] hover:bg-(--row-fill) hover:[--row-fill:color-mix(in_srgb,var(--sidebar-accent)_60%,var(--sidebar))] has-[a[data-state=open]]:bg-(--row-fill) has-[a[data-state=open]]:[--row-fill:color-mix(in_srgb,var(--sidebar-accent)_60%,var(--sidebar))]";

export const HEADER_ACTION = `grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-state-hover hover:text-foreground aria-expanded:bg-state-active aria-expanded:text-foreground ${FOCUS_RING}`;

export const LIST_TEXT = "text-[13px]";

export const TILE = {
  compact: {
    tile: "size-7 rounded-[8px]",
    emoji: "text-base",
    initials: "text-2xs",
    badge: "size-3.5 rounded-[5px]",
    badgeIcon: "size-[11px]",
  },
  row: {
    tile: "size-[38px] rounded-[10px]",
    emoji: "text-[21px]",
    initials: "text-sm",
    badge: "size-3.5 rounded-[5px]",
    badgeIcon: "size-[11px]",
  },
  pin: {
    tile: "size-14 rounded-[14px]",
    emoji: "text-[31px]",
    initials: "text-xl",
    badge: "size-4 rounded-[5px]",
    badgeIcon: "size-[13px]",
  },
  preview: {
    tile: "size-10 rounded-[10px]",
    emoji: "text-2xl",
    initials: "text-sm",
    badge: "size-3.5 rounded-[5px]",
    badgeIcon: "size-[11px]",
  },
} as const;

/** The tile under an emoji. The tints stay the same in both themes, as the faces' do. */
export const EMOJI_BACKGROUND = {
  white: "bg-white ring-1 ring-black/10 ring-inset",
  gray: "bg-[#e4e4e7] ring-1 ring-black/10 ring-inset",
  black: "bg-[#18181b] ring-1 ring-white/15 ring-inset",
  pink: "bg-[#ffd5dc] ring-1 ring-black/10 ring-inset",
  orange: "bg-[#ffdfbf] ring-1 ring-black/10 ring-inset",
  amber: "bg-[#fde9a8] ring-1 ring-black/10 ring-inset",
  green: "bg-[#c1f4c5] ring-1 ring-black/10 ring-inset",
  teal: "bg-[#b5ece2] ring-1 ring-black/10 ring-inset",
  sky: "bg-[#b6e3f4] ring-1 ring-black/10 ring-inset",
  indigo: "bg-[#d1d4f9] ring-1 ring-black/10 ring-inset",
  violet: "bg-[#c0aede] ring-1 ring-black/10 ring-inset",
  none: "",
} as const satisfies Record<EmojiBackground, string>;

export const LOGO_BADGE = "size-3.5 rounded-[4px]";

export const SECTION_TEXT = "text-[12px]";

export const SECTION_TITLE = `${SECTION_TEXT} font-semibold text-foreground/70`;

export const AGE_TEXT = "shrink-0 tabular-nums text-2xs text-muted-foreground";
