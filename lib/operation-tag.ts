import { useEffect, useRef } from "react";

/** Names the operation on the tool's capability root, so the runtime sees an executable surface. */
export function useOperationTag() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-capability]");
    if (root && !root.getAttribute("data-operation")) root.setAttribute("data-operation", "text-transform");
  }, []);
  return ref;
}
