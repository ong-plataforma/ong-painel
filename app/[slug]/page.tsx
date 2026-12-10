"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useOng } from "@/lib/session/ong";
import { homeFor } from "@/lib/session/permissions";

export default function OngHomePage() {
  const router = useRouter();
  const { slug, role } = useOng();

  useEffect(() => router.replace(homeFor(slug, role)), [router, slug, role]);

  return null;
}
