import { experimental_useRpcMutation } from "@get-bb/plugin-sdk/app";
import {
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";

import { moveCaptain } from "@/lib/captain-order";
import { planPlacement, type PlacementList } from "@/lib/captain-placement";
import type { CaptainEntry } from "@/lib/model";
import { rpcContract } from "@/lib/rpc";
import { toastFailure } from "@/lib/toast";
import type { FolderActions } from "./use-folder-actions";

/** Where a dragged captain would land: before or after a row, or at the end of a folder. */
export type DropTarget =
  { threadId: string; after: boolean } | { folderId: string };

export type CaptainReorder = {
  drag: { threadId: string; over: DropTarget | null } | null;
  setDrag: (drag: { threadId: string; over: DropTarget | null } | null) => void;
  pending: boolean;
  /** The handle a key press moved, which keeps focus while the list redraws. */
  keyboardHandle: MutableRefObject<HTMLButtonElement | null>;
  /** Puts a captain before `beforeThreadId` (the end when null) in a folder's list. */
  place: (
    threadId: string,
    folderId: string | null,
    beforeThreadId: string | null,
  ) => void;
};

/**
 * Drag and keyboard reordering of captains across the lists on screen:
 * a drop in another folder's list moves the captain there and orders it.
 */
export function useCaptainReorder(
  lists: readonly PlacementList[],
  folders: FolderActions,
  shown: readonly CaptainEntry[],
): CaptainReorder {
  const reorder = experimental_useRpcMutation({
    contract: rpcContract,
    method: "captains_reorder",
    optimistic: ({ threadId, beforeThreadId }, cache) => {
      cache.update("captains_list", null, (current) =>
        moveCaptain(current, threadId, beforeThreadId),
      );
    },
  });
  const [drag, setDrag] = useState<CaptainReorder["drag"]>(null);
  const keyboardHandle = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    const handle = keyboardHandle.current;
    if (handle === null) return;
    if (
      document.activeElement === document.body ||
      document.activeElement === handle
    )
      handle.focus();
    if (!reorder.isPending || document.activeElement !== handle)
      keyboardHandle.current = null;
  }, [shown, reorder.isPending]);

  const place: CaptainReorder["place"] = (
    threadId,
    folderId,
    beforeThreadId,
  ) => {
    if (reorder.isPending) return;
    const plan = planPlacement(lists, threadId, { folderId, beforeThreadId });
    if (plan === null) return;
    if (plan.moves) folders.moveCaptain(threadId, folderId);
    if (plan.reorders)
      reorder
        .mutate({ threadId, beforeThreadId })
        .catch((cause: unknown) =>
          toastFailure("Could not save captain order", cause),
        );
  };

  return { drag, setDrag, pending: reorder.isPending, keyboardHandle, place };
}
