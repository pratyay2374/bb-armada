import { EmojiPicker as Picker, type SkinTone } from "frimousse";
import { useEffect, useRef, useState } from "react";

import { useStoredState } from "@/hooks/use-stored-state";
import {
  loadEmojiData,
  parseRecentEmojis,
  withRecentEmoji,
} from "@/lib/emoji-data";
import { FOCUS_RING } from "@/lib/styles";
import { cn } from "@/lib/utils";

/** One per category of the bundled data, in its order. */
export const EMOJI_TABS = [
  { icon: "😀", label: "Smileys & emotion" },
  { icon: "👋", label: "People & body" },
  { icon: "🐻", label: "Animals & nature" },
  { icon: "🍔", label: "Food & drink" },
  { icon: "✈️", label: "Travel & places" },
  { icon: "⚽", label: "Activities" },
  { icon: "💡", label: "Objects" },
  { icon: "🔣", label: "Symbols" },
  { icon: "🏁", label: "Flags" },
] as const;

const SKIN_TONES = [
  { tone: "none", hand: "✋", label: "Default skin tone" },
  { tone: "light", hand: "✋🏻", label: "Light skin tone" },
  { tone: "medium-light", hand: "✋🏼", label: "Medium-light skin tone" },
  { tone: "medium", hand: "✋🏽", label: "Medium skin tone" },
  { tone: "medium-dark", hand: "✋🏾", label: "Medium-dark skin tone" },
  { tone: "dark", hand: "✋🏿", label: "Dark skin tone" },
] as const satisfies readonly { tone: SkinTone; hand: string; label: string }[];

const parseSkinTone = (raw: string): SkinTone | undefined =>
  SKIN_TONES.find(({ tone }) => tone === JSON.parse(raw))?.tone;

const EMOJI_BUTTON =
  "grid size-8 cursor-pointer place-items-center rounded-md text-xl leading-none";
const HEADING = "px-1.5 pt-2 pb-1 text-2xs font-medium text-muted-foreground";

/** Search, category tabs, recents and the whole emoji set; a pick calls `onPick`. */
function EmojiPanel({ onPick }: { onPick: (emoji: string) => void }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState(0);
  const [recents, setRecents] = useStoredState<string[]>(
    "armada/emoji-recents",
    parseRecentEmojis,
    [],
  );
  const [skinTone, setSkinTone] = useStoredState<SkinTone>(
    "armada/emoji-skin-tone",
    parseSkinTone,
    "none",
  );
  const toneIndex = SKIN_TONES.findIndex(({ tone }) => tone === skinTone);
  const nextTone = SKIN_TONES[(toneIndex + 1) % SKIN_TONES.length]!;
  const browsing = search === "";

  const pick = (emoji: string) => {
    setRecents(withRecentEmoji(recents, emoji));
    onPick(emoji);
  };
  const categories = () =>
    viewportRef.current?.querySelectorAll<HTMLElement>(
      "[frimousse-category]:not([aria-hidden] *)",
    ) ?? [];

  return (
    <Picker.Root
      columns={8}
      skinTone={skinTone}
      resolveEmojiData={loadEmojiData}
      onEmojiSelect={({ emoji }) => pick(emoji)}
      className="flex h-[340px] w-[288px] flex-col"
    >
      <div className="flex gap-1.5 p-2 pb-1.5">
        <Picker.Search
          autoFocus
          aria-label="Search emoji"
          placeholder="Search emoji"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={cn(
            "h-8 min-w-0 flex-1 appearance-none rounded-md border border-input bg-transparent px-2.5 text-sm text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
            FOCUS_RING,
          )}
        />
        <button
          type="button"
          aria-label={`Skin tone: ${SKIN_TONES[toneIndex]?.label}. Switch to ${nextTone.label}`}
          title="Skin tone"
          onClick={() => setSkinTone(nextTone.tone)}
          className={cn(
            "grid size-8 shrink-0 cursor-pointer place-items-center rounded-md border border-border text-base leading-none hover:bg-accent",
            FOCUS_RING,
          )}
        >
          {SKIN_TONES[toneIndex]?.hand}
        </button>
      </div>
      {browsing ? (
        <div
          role="toolbar"
          aria-label="Emoji categories"
          className="flex justify-between border-b border-border px-2 pb-1.5"
        >
          {EMOJI_TABS.map(({ icon, label }, index) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              title={label}
              aria-current={tab === index ? "true" : undefined}
              onClick={() => {
                const target = categories()[index];
                if (target !== undefined)
                  viewportRef.current?.scrollTo({ top: target.offsetTop });
              }}
              className={cn(
                "grid size-7 cursor-pointer place-items-center rounded-md text-sm leading-none opacity-60 grayscale hover:bg-accent hover:opacity-100 hover:grayscale-0 aria-[current]:bg-accent aria-[current]:opacity-100 aria-[current]:grayscale-0",
                FOCUS_RING,
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      ) : null}
      {browsing && recents.length > 0 ? (
        <div className="px-2">
          <div className={HEADING}>Recent</div>
          <div className="flex">
            {recents.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`Recent: ${emoji}`}
                onClick={() => pick(emoji)}
                className={cn(EMOJI_BUTTON, "hover:bg-accent", FOCUS_RING)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <Picker.Viewport
        ref={viewportRef}
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop + 1;
          const passed = Array.from(categories()).filter(
            (node) => node.offsetTop <= top,
          );
          setTab(Math.max(0, passed.length - 1));
        }}
        className="relative min-h-0 flex-1 outline-none"
      >
        <Picker.Loading className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
          Loading…
        </Picker.Loading>
        <Picker.Empty className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
          No emoji found
        </Picker.Empty>
        <Picker.List
          className="select-none pb-2"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div {...props} className={cn(HEADING, "bg-popover px-3.5")}>
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div {...props} className="scroll-my-2 px-2">
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                className={cn(EMOJI_BUTTON, "data-[active]:bg-accent")}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </Picker.Viewport>
    </Picker.Root>
  );
}

/**
 * The button that opens the emoji picker in a panel hanging from the right
 * edge of the nearest positioned ancestor. A pick closes it.
 */
export function EmojiPickerButton({
  inUse,
  onPick,
}: {
  /** Whether the avatar shows an emoji now. */
  inUse: boolean;
  onPick: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div ref={rootRef} className="contents">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Pick an emoji"
        title="Pick an emoji"
        data-in-use={inUse ? "" : undefined}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "-ml-1.5 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border border-border text-sm grayscale hover:grayscale-0 aria-expanded:bg-background aria-expanded:grayscale-0 data-[in-use]:bg-background data-[in-use]:grayscale-0",
          FOCUS_RING,
        )}
      >
        🙂
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label="Pick an emoji"
          data-emoji-picker=""
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            close();
          }}
          className="absolute top-full right-0 z-20 mt-2 origin-top-right overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none starting:scale-95 starting:opacity-0"
        >
          <EmojiPanel
            onPick={(emoji) => {
              onPick(emoji);
              close();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
