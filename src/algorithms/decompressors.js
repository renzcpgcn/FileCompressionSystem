import {
  deserializeTree,
  uint8ArrayToBitString,
  decodeHuffmanData,
  reconstructBrotliTokens,
  reconstructZstdTokens
} from './decompressorsUtils';

import { computeSHA256Hash } from './hashUtils';

export async function decompressBrotliEnhanced(file, originalHash = null) {
  const startTime = performance.now();
  const buffer = await file.arrayBuffer();
  const combined = new Uint8Array(buffer);

  const treeLength =
    (combined[0] << 24) |
    (combined[1] << 16) |
    (combined[2] << 8) |
    combined[3];

  const treeData = combined.slice(4, 4 + treeLength);
  const compressedData = combined.slice(4 + treeLength);

  const tree = deserializeTree(treeData);
  const bitStr = uint8ArrayToBitString(compressedData);
  const tokens = decodeHuffmanData(bitStr, tree);
  const outputData = reconstructBrotliTokens(tokens);

  const decompressedHash = await computeSHA256Hash(outputData.buffer);
  const hashMatch = originalHash ? originalHash === decompressedHash : null;

  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  return {
    decompressedSize: outputData.length,
    decompressionTime: (endTime - startTime) / 1000,
    memoryUsageBytes: buffer.byteLength + outputData.length,
    decompressedHash,
    hashMatch,
    blob,
    downloadUrl,
  };
}

export async function decompressZstdEnhanced(file, originalHash = null) {
  const startTime = performance.now();
  const buffer = await file.arrayBuffer();
  const combined = new Uint8Array(buffer);

  const treeLength =
    (combined[0] << 24) |
    (combined[1] << 16) |
    (combined[2] << 8) |
    combined[3];

  const treeData = combined.slice(4, 4 + treeLength);
  const compressedData = combined.slice(4 + treeLength);

  const tree = deserializeTree(treeData);
  const bitStr = uint8ArrayToBitString(compressedData);
  const tokens = decodeHuffmanData(bitStr, tree);
  const outputData = reconstructZstdTokens(tokens);

  const decompressedHash = await computeSHA256Hash(outputData.buffer);
  const hashMatch = originalHash ? originalHash === decompressedHash : null;

  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  return {
    decompressedSize: outputData.length,
    decompressionTime: (endTime - startTime) / 1000,
    memoryUsageBytes: buffer.byteLength + outputData.length,
    decompressedHash,
    hashMatch,
    blob,
    downloadUrl,
  };
}


