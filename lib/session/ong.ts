"use client";

import { createContext, useContext } from "react";
import type { Membership } from "@/lib/api/schemas";

const OngContext = createContext<Membership | null>(null);

export const OngProvider = OngContext.Provider;

/** ONG ativa (a da URL) e o perfil da pessoa nela. */
export function useOng(): Membership {
  const ong = useContext(OngContext);
  if (!ong) throw new Error("useOng só vale dentro de /{slug}.");
  return ong;
}
