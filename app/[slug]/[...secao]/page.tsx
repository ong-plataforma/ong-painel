"use client";

import { useParams } from "next/navigation";
import { DocumentTitle, NotFoundState } from "@/components/states";
import { Card } from "@/components/ui/card";
import { useOng } from "@/lib/session/ong";
import { homeFor, SECTIONS } from "@/lib/session/permissions";

// Provisório: cada seção ganha a própria rota nas issues #8 e #9, e este arquivo sai.
export default function PendingSectionPage() {
  const { secao } = useParams<{ secao: string[] }>();
  const { slug, perfil } = useOng();
  const section = SECTIONS.find((item) => item.path === secao[0]);

  if (!section) return <NotFoundState href={homeFor(slug, perfil)} />;

  return (
    <>
      <DocumentTitle title={section.label} />
      <h1 className="text-2xl font-semibold">{section.label}</h1>
      <Card>
        <p className="text-muted">Esta área ainda está em construção.</p>
      </Card>
    </>
  );
}
