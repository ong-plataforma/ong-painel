"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Toaster } from "sonner";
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
  return (
    // Sem janela de deduplicação: voltar a uma tela logo depois de uma ação busca de novo
    // (requisições simultâneas continuam sendo uma só).
    <SWRConfig value={{ shouldRetryOnError: false, dedupingInterval: 0 }}>
      {children}
      <Toaster
        position="top-center"
        theme="system"
        style={
          {
            "--normal-bg": "var(--surface)",
            "--normal-text": "var(--foreground)",
            "--normal-border": "var(--border-strong)",
            zIndex: 40,
          } as React.CSSProperties
        }
      />
    </SWRConfig>
  );
}
