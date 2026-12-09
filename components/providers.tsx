"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { SWRConfig } from "swr";
import { setUnauthorizedHandler } from "@/lib/api/client";
import { loginUrl } from "@/lib/session/redirect";

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setUnauthorizedHandler((expired) => router.replace(loginUrl(pathname, expired)));
  }, [router, pathname]);

  // Cache só em memória; sem repetir sozinho quando a API falha.
  return <SWRConfig value={{ shouldRetryOnError: false }}>{children}</SWRConfig>;
}
