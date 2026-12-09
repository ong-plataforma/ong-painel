"use client";

import { createContext, useContext } from "react";
import type { Vinculo } from "@/lib/api/schemas";

const OngContext = createContext<Vinculo | null>(null);

export const OngProvider = OngContext.Provider;

/** ONG ativa (a da URL) e o perfil da pessoa nela. */
export function useOng(): Vinculo {
  const ong = useContext(OngContext);
  if (!ong) throw new Error("useOng só vale dentro de /{slug}.");
  return ong;
}
