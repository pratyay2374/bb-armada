import { experimental_useRpcQuery } from "@get-bb/plugin-sdk/app";

import type { CaptainFolder } from "@/lib/captain-folders";
import { rpcContract } from "@/lib/rpc";

export type FoldersRead =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; folders: readonly CaptainFolder[] };

/** Data wins over a later refresh error, which keeps the last good list. */
export function useCaptainFolders(): FoldersRead {
  const { data, error } = experimental_useRpcQuery({
    contract: rpcContract,
    method: "folders_list",
    input: null,
  });
  if (data !== undefined) return { status: "ready", folders: data };
  return error === null ? { status: "loading" } : { status: "error" };
}
