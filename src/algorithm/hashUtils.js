export async function computeSHA256Hash(buffer) {
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

export function computeByteMatchPercentage(originalBuffer, decompressedBuffer) {
  const original = new Uint8Array(originalBuffer);
  const decompressed = new Uint8Array(decompressedBuffer);
  const minLength = Math.min(original.length, decompressed.length);
  let matchCount = 0;

  for (let i = 0; i < minLength; i++) {
    if (original[i] === decompressed[i]) matchCount++;
  }

  const total = Math.max(original.length, decompressed.length);
  return (matchCount / total) * 100;
}
