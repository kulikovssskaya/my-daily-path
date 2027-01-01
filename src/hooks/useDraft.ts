"use client";

import * as React from "react";

/** Text that survives a reload on this device. */
export function useDraft(key: string) {
  const [value, setValue] = React.useState("");

  React.useEffect(() => {
    try {
      setValue(localStorage.getItem(key) ?? "");
    } catch {
      setValue("");
    }
  }, [key]);

  const update = React.useCallback(
    (next: string) => {
      setValue(next);
      try {
        if (next) localStorage.setItem(key, next);
        else localStorage.removeItem(key);
      } catch {
        /* storage unavailable: the text still lives on the page */
      }
    },
    [key]
  );

  return [value, update] as const;
}
