#!/usr/bin/env node
// Writes lib/emoji-data.json, the emoji picker's bundled data, from
// emojibase-data. Run it after bumping emojibase-data or MAX_VERSION.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

/** The newest Emoji version the picker lists; newer glyphs do not draw on current systems. */
const MAX_VERSION = 16;
const TONES = ["light", "medium-light", "medium", "medium-dark", "dark"];

const require = createRequire(import.meta.url);
const read = async (name) =>
  JSON.parse(
    await readFile(require.resolve(`emojibase-data/en/${name}.json`), "utf8"),
  );
const title = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const [emojis, messages] = await Promise.all([read("data"), read("messages")]);
const groups = messages.groups.filter((group) => group.key !== "component");
const data = {
  categories: groups.map((group) => [group.order, title(group.message)]),
  skinTones: TONES.map(
    (tone) =>
      messages.skinTones.find((candidate) => candidate.key === tone).message,
  ).map(title),
  // One row per emoji: glyph, category, label, tags, then its five skin tones.
  emojis: emojis
    .filter(
      (emoji) =>
        "group" in emoji &&
        emoji.version <= MAX_VERSION &&
        groups.some((group) => group.order === emoji.group),
    )
    .map((emoji) => {
      const skins = TONES.map(
        (_, index) =>
          emoji.skins?.find((skin) => skin.tone === index + 1)?.emoji,
      );
      return [
        emoji.emoji,
        emoji.group,
        title(emoji.label),
        (emoji.tags ?? []).join(" "),
        ...(skins.every((skin) => skin !== undefined) ? [skins] : []),
      ];
    }),
};

const target = fileURLToPath(
  new URL("../lib/emoji-data.json", import.meta.url),
);
await writeFile(target, `${JSON.stringify(data)}\n`);
console.log(`${data.emojis.length} emojis, ${target}`);
