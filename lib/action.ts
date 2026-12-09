"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { focusContentIfLost } from "@/lib/focus";

const UNKNOWN = "Algo falhou. Tente de novo.";

export function errorText(error: ApiError): string {
  return error.detail ?? error.message;
}

/** Uma ação de escrita: ocupado, erro e nada repetido sozinho. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await action();
      focusContentIfLost();
      return true;
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError(0, UNKNOWN));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run, reset: () => setError(null) };
}
