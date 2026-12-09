"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimalForm } from "@/components/animal-form";
import { PageHeader } from "@/components/page-header";
import { api } from "@/lib/api/client";
import { animalSchema, envelope } from "@/lib/api/schemas";
import { useOng } from "@/lib/session/ong";

export default function NewAnimalPage() {
  const router = useRouter();
  const { slug } = useOng();

  return (
    <>
      <PageHeader
        title="Cadastrar animal"
        back={{ href: `/${slug}/animais`, label: "Voltar para animais" }}
      >
        <p className="text-muted">Salve o rascunho para liberar as fotos.</p>
      </PageHeader>
      <AnimalForm
        submitLabel="Salvar rascunho"
        variant="primary"
        onSubmit={async (input) => {
          const animal = await api(`/ongs/${slug}/animals`, envelope(animalSchema), {
            method: "POST",
            body: input,
          });
          toast.success("Rascunho salvo.");
          router.replace(`/${slug}/animais/${animal.id}`);
        }}
      />
    </>
  );
}
