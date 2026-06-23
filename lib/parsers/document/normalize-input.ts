import type { DocumentFile } from "./types";

export async function normalizeDocumentInput(
  file: DocumentFile | File | Blob,
): Promise<DocumentFile> {
  if (isDocumentFile(file)) {
    return file;
  }

  const arrayBuffer = await file.arrayBuffer();
  const name = file instanceof File ? file.name : "untitled";
  const mimeType = file.type || undefined;

  return {
    name,
    content: Buffer.from(arrayBuffer),
    mimeType,
  };
}

function isDocumentFile(file: DocumentFile | File | Blob): file is DocumentFile {
  return "content" in file && Buffer.isBuffer(file.content);
}
