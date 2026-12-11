// Limites da API (ong-api, Images.php): acima deles o envio responde 422.
export const MAX_BYTES = 10 * 1024 * 1024;
// A API aceita até 33 MP em JPEG, mas decide pelo conteúdo, e `file.type` vem da
// extensão: o limite menor vale para todos.
const MAX_PIXELS = 25_000_000;
const MAX_SIDE = 10_000;
// A API reduz para 1600 px; 4000 sobra e fica longe de todos os limites.
const TARGET_SIDE = 4000;

/** Novas medidas de uma foto que a API recusaria; `null` se ela pode ir como está. */
export function targetSize(width: number, height: number, bytes: number) {
  const side = Math.max(width, height);
  if (width * height <= MAX_PIXELS && side <= MAX_SIDE && bytes <= MAX_BYTES) return null;

  const ratio = Math.min(1, TARGET_SIDE / side);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Reduz no navegador a foto de celular grande demais, em JPEG. Se o navegador
 * não conseguir, devolve o original e a API explica a recusa.
 */
export async function fitPhoto(file: File): Promise<File> {
  try {
    // O bitmap já vem girado conforme o EXIF.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const size = targetSize(bitmap.width, bitmap.height, file.size);
    if (!size) {
      bitmap.close();
      return file;
    }

    const canvas = Object.assign(document.createElement("canvas"), size);
    const context = canvas.getContext("2d")!;
    // JPEG não tem transparência: sem o fundo, o transparente sairia preto.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
