import { describe, expect, it } from "vitest";
import { EMOJI_TABS } from "../components/emoji-picker";
import { avatarSchema, parseStoredCaptain } from "../lib/captains";
import { loadEmojiData, withRecentEmoji } from "../lib/emoji-data";

const stored = (avatar: unknown) => ({
  threadId: "thr_a",
  avatar,
  createdAt: "2026-01-01T00:00:00.000Z",
});

describe("an emoji avatar's background", () => {
  it("is kept with the emoji on a stored record", () => {
    const avatar = {
      style: "emoji",
      seed: "s",
      emoji: "🦊",
      background: "sky",
    };
    expect(parseStoredCaptain(stored(avatar))?.avatar).toEqual(avatar);
  });

  it("is white on a record saved before backgrounds", () => {
    const avatar = { style: "emoji", seed: "s", emoji: "🦊" };
    const parsed = parseStoredCaptain(stored(avatar))?.avatar;
    expect(parsed).toMatchObject(avatar);
    expect(parsed).not.toHaveProperty("background", expect.anything());
  });

  it("falls back to white when a stored one is not in the palette", () => {
    const parsed = parseStoredCaptain(
      stored({ style: "emoji", seed: "s", emoji: "🦊", background: "plaid" }),
    )?.avatar;
    expect(parsed).toMatchObject({ style: "emoji", emoji: "🦊" });
    expect(parsed).not.toHaveProperty("background", expect.anything());
  });

  it("is refused on a save when it is not in the palette", () => {
    const avatar = {
      style: "emoji",
      seed: "s",
      emoji: "🦊",
      background: "plaid",
    };
    expect(avatarSchema.safeParse(avatar).success).toBe(false);
  });
});

describe("the bundled emoji", () => {
  it("can each be saved as an avatar, in every skin tone", async () => {
    const { emojis } = await loadEmojiData();
    expect(emojis.length).toBeGreaterThan(1800);
    const refused = emojis
      .flatMap(({ emoji, skins }) => [emoji, ...Object.values(skins ?? {})])
      .filter(
        (emoji) =>
          !avatarSchema.safeParse({ style: "emoji", seed: "s", emoji }).success,
      );
    expect(refused).toEqual([]);
  });

  it("has a tab for each category, in order", async () => {
    const { categories } = await loadEmojiData();
    expect(categories.map(({ label }) => label)).toEqual(
      EMOJI_TABS.map(({ label }) => label),
    );
  });
});

describe("withRecentEmoji", () => {
  it("moves a repeat pick to the front and keeps eight", () => {
    const recents = ["1", "2", "3", "4", "5", "6", "7", "8"];
    expect(withRecentEmoji(recents, "3")).toEqual([
      "3",
      "1",
      "2",
      "4",
      "5",
      "6",
      "7",
      "8",
    ]);
    expect(withRecentEmoji(recents, "9")).toEqual([
      "9",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
    ]);
  });
});
