import { experimental_useRpcMutation } from "@get-bb/plugin-sdk/app";

import {
  NEW_FOLDER_NAME,
  addFolder,
  removeFolder,
  updateFolder,
  withFolder,
  withoutFolder,
} from "@/lib/captain-folders";
import { rpcContract } from "@/lib/rpc";
import { toastFailure } from "@/lib/toast";

export type FolderActions = {
  /**
   * Makes a folder named "New folder" and returns its id at once; a captain
   * given to `with` moves in once the folder is stored.
   */
  create: (options?: { with?: string }) => string;
  rename: (id: string, name: string) => void;
  setCollapsed: (id: string, collapsed: boolean) => void;
  remove: (id: string) => void;
  /** A null folder ungroups the captain. */
  moveCaptain: (threadId: string, folderId: string | null) => void;
};

export function useFolderActions(): FolderActions {
  const create = experimental_useRpcMutation({
    contract: rpcContract,
    method: "folders_create",
    optimistic: ({ id, name }, cache) =>
      cache.update("folders_list", null, (current) =>
        addFolder(current, { id, name, collapsed: false }),
      ),
  });
  const update = experimental_useRpcMutation({
    contract: rpcContract,
    method: "folders_update",
    optimistic: ({ id, ...change }, cache) =>
      cache.update("folders_list", null, (current) =>
        updateFolder(current, id, change),
      ),
  });
  const remove = experimental_useRpcMutation({
    contract: rpcContract,
    method: "folders_delete",
    optimistic: ({ id }, cache) => {
      cache.update("folders_list", null, (current) =>
        removeFolder(current, id),
      );
      cache.update("captains_list", null, (current) =>
        withoutFolder(current, id),
      );
    },
  });
  const move = experimental_useRpcMutation({
    contract: rpcContract,
    method: "captains_move",
    optimistic: ({ threadId, folderId }, cache) =>
      cache.update("captains_list", null, (current) =>
        current.map((record) =>
          record.threadId === threadId ? withFolder(record, folderId) : record,
        ),
      ),
  });

  const moveCaptain = (threadId: string, folderId: string | null) => {
    move
      .mutate({ threadId, folderId })
      .catch((cause: unknown) =>
        toastFailure("Could not move the captain", cause),
      );
  };

  return {
    create: (options) => {
      const id = crypto.randomUUID();
      create.mutate({ id, name: NEW_FOLDER_NAME }).then(
        () => {
          if (options?.with !== undefined) moveCaptain(options.with, id);
        },
        (cause: unknown) => toastFailure("Could not create the folder", cause),
      );
      return id;
    },
    rename: (id, name) => {
      update
        .mutate({ id, name })
        .catch((cause: unknown) =>
          toastFailure("Could not rename the folder", cause),
        );
    },
    setCollapsed: (id, collapsed) => {
      update
        .mutate({ id, collapsed })
        .catch((cause: unknown) =>
          toastFailure("Could not save the folder", cause),
        );
    },
    remove: (id) => {
      remove
        .mutate({ id })
        .catch((cause: unknown) =>
          toastFailure("Could not delete the folder", cause),
        );
    },
    moveCaptain,
  };
}
