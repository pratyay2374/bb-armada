import type { EmojiData } from "frimousse";

const TONES = [
  "light",
  "medium-light",
  "medium",
  "medium-dark",
  "dark",
] as const;

/** `lib/emoji-data.json` as `scripts/build-emoji-data.mjs` writes it. */
type Packed = {
  categories: [index: number, label: string][];
  skinTones: string[];
  emojis: [
    emoji: string,
    category: number,
    label: string,
    tags: string,
    skins?: string[],
  ][];
};

const byTone = (values: readonly string[]) =>
  Object.fromEntries(
    TONES.map((tone, index) => [tone, values[index] ?? ""]),
  ) as Record<(typeof TONES)[number], string>;

export function unpackEmojiData(packed: Packed): EmojiData {
  return {
    locale: "en",
    categories: packed.categories.map(([index, label]) => ({ index, label })),
    skinTones: byTone(packed.skinTones),
    emojis: packed.emojis.map(([emoji, category, label, tags, skins]) => ({
      emoji,
      category,
      label,
      version: 0,
      tags: tags === "" ? [] : tags.split(" "),
      ...(skins === undefined ? {} : { skins: byTone(skins) }),
    })),
  };
}

let loaded: Promise<EmojiData> | undefined;

/** The picker's emoji, bundled with the plugin so opening it fetches nothing. */
export function loadEmojiData(): Promise<EmojiData> {
  loaded ??= import("./emoji-data.json").then((module) =>
    unpackEmojiData(module.default as unknown as Packed),
  );
  return loaded;
}

const RECENTS_MAX = 8;

export function parseRecentEmojis(raw: string): string[] | undefined {
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((entry): entry is string => typeof entry === "string")
    .slice(0, RECENTS_MAX);
}

/** The recents with `emoji` moved to the front. */
export function withRecentEmoji(recents: readonly string[], emoji: string) {
  return [emoji, ...recents.filter((recent) => recent !== emoji)].slice(
    0,
    RECENTS_MAX,
  );
}
