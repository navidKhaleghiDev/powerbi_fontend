export const parseDownloadFilename = (
  disposition: string | null | undefined,
  fallback: string,
): string => {
  const encoded = disposition?.match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i)?.[1];
  const plain = disposition?.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  let filename = plain?.[1] ?? plain?.[2] ?? fallback;
  if (encoded) {
    try {
      filename = decodeURIComponent(encoded.trim().replace(/^"|"$/g, ''));
    } catch {
      /* Use plain filename. */
    }
  }
  return (
    [...filename.trim()]
      .map((character) =>
        character.charCodeAt(0) < 32 ||
        character.charCodeAt(0) === 127 ||
        character === '/' ||
        character === '\\'
          ? '_'
          : character,
      )
      .join('') || fallback
  );
};

export const saveBlob = (blob: Blob, filename: string): void => {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = parseDownloadFilename(null, filename);
  anchor.style.display = 'none';
  try {
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(url);
  }
};
