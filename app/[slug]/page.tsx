"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { homeFor } from "@/lib/session/permissions";
import { useOng } from "@/lib/session/ong";

export default function OngHomePage() {
  const router = useRouter();
  const { slug, perfil } = useOng();

  useEffect(() => router.replace(homeFor(slug, perfil)), [router, slug, perfil]);

  return null;
}
