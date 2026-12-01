import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { EASE_OUT } from "./disclosure";

/**
 * Content that folds away by height, staying mounted so it can ease both ways.
 * It clips only vertically, so a focus ring keeps its sides.
 */
export function Collapse({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div
      inert={!open}
      aria-hidden={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] motion-reduce:transition-none",
        EASE_OUT,
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 min-w-0 overflow-y-clip">{children}</div>
    </div>
  );
}
