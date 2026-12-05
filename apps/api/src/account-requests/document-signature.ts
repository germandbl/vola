// Los primeros bytes de cada formato. El tipo que manda el navegador lo elige quien sube el archivo,
// así que revisamos el contenido para no guardar otra cosa disfrazada de foto o PDF.
const SIGNATURE_BY_CONTENT_TYPE: Record<string, number[]> = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46, 0x2d],
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

export function hasMatchingSignature(
  content: Buffer,
  contentType: string,
): boolean {
  const signature = SIGNATURE_BY_CONTENT_TYPE[contentType];
  if (!signature) return false;
  if (content.length < signature.length) return false;
  return signature.every((byte, index) => content[index] === byte);
}
