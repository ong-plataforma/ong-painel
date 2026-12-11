"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimalForm } from "@/components/animal-form";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api/client";
import { animalSchema, envelope } from "@/lib/api/schemas";
import { PUBLICATION } from "@/lib/labels";
import { useOng } from "@/lib/session/ong";

const schema = envelope(animalSchema);

export default function NewAnimalPage() {
  const router = useRouter();
  const { slug } = useOng();
  const list = `/${slug}/animais`;

  return (
    <>
      <PageHeader title="Novo animal" back={{ href: list, label: "Animais" }}>
        <div>
          <Badge tone={PUBLICATION.draft.tone}>{PUBLICATION.draft.label}</Badge>
        </div>
        <p className="text-muted">Cadastre o animal. Ele fica como rascunho até a análise.</p>
      </PageHeader>
      <AnimalForm
        cancelHref={list}
        photos={<p className="text-sm text-muted">Salve o animal para enviar as fotos.</p>}
        onSubmit={async ({ input, status }) => {
          const animal = await api(`/ongs/${slug}/animals`, schema, {
            method: "POST",
            body: input,
          });
          // O cadastro já existe: uma falha aqui não pode levar a cadastrar de novo.
          let statusSaved = true;
          if (status !== animal.status) {
            await api(`/ongs/${slug}/animals/${animal.id}/status`, schema, {
              method: "PUT",
              body: { status },
            }).catch(() => (statusSaved = false));
          }
          if (statusSaved) toast.success("Rascunho salvo.");
          else toast.error("Rascunho salvo, mas o status não mudou. Salve de novo.");
          router.replace(`${list}/${animal.id}`);
        }}
      />
    </>
  );
}
