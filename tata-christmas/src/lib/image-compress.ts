export async function compressProofImage(
  file: File,
  maxWidth = 1280,
  quality = 0.72
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Envie um arquivo de imagem válido (PNG, JPG ou WebP).");
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const targetWidth = Math.round(bitmap.width * scale);
  const targetHeight = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality)
  );

  if (!blob) {
    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!jpegBlob) return file;
    return new File([jpegBlob], "comprovante.jpg", { type: "image/jpeg" });
  }

  return new File([blob], "comprovante.webp", { type: "image/webp" });
}