import { useEffect, useMemo, useRef, useState } from "react";
import { useSdk, type PluginSidebarThread } from "@get-bb/plugin-sdk/app";

/** A thread's latest assistant message, "" when it has none, read when the thread last changed (its `updatedAt`). */
type PreviewRead = { stamp: number; text: string };

/** A preview is the message's Markdown source; a row has room for its words only. */
const oneLine = (preview: string) =>
  preview
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]+|^\s*(?:#+|>|[-+])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Each thread's latest assistant message as one line, by thread id. A message
 * is read again only when its thread changes. A read that fails leaves the
 * last one standing, and a thread with no message has no entry.
 */
export function useCaptainPreviews(
  threads: readonly PluginSidebarThread[],
): ReadonlyMap<string, string> {
  const sdk = useSdk();
  const [reads, setReads] = useState<ReadonlyMap<string, PreviewRead>>(
    () => new Map(),
  );
  const latest = useRef(reads);
  latest.current = reads;
  const wanted = threads
    .map((thread) => `${thread.id}@${thread.updatedAt}`)
    .join(",");

  useEffect(() => {
    const stamps = new Map(
      (wanted === "" ? [] : wanted.split(",")).map((key) => {
        const [id, stamp] = key.split("@") as [string, string];
        return [id, Number(stamp)];
      }),
    );
    if ([...latest.current.keys()].some((id) => !stamps.has(id)))
      setReads(
        (current) => new Map([...current].filter(([id]) => stamps.has(id))),
      );
    const controller = new AbortController();
    for (const [id, stamp] of stamps) {
      if (latest.current.get(id)?.stamp === stamp) continue;
      sdk.threads
        .conversationOutline({
          threadId: id,
          role: "assistant",
          signal: controller.signal,
        })
        .then(
          ({ items }) =>
            setReads((current) =>
              new Map(current).set(id, {
                stamp,
                text: oneLine(items.at(-1)?.preview ?? ""),
              }),
            ),
          () => {},
        );
    }
    return () => controller.abort();
  }, [sdk, wanted]);

  return useMemo(
    () =>
      new Map(
        [...reads]
          .filter(([, read]) => read.text !== "")
          .map(([id, read]) => [id, read.text]),
      ),
    [reads],
  );
}
