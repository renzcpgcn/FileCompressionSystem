import {
  deserializeTree,
  uint8ArrayToBitString,
  decodeHuffmanData,
  reconstructBrotliTokens,
  reconstructZstdTokens
} from './decompressorsUtils';

import { computeSHA256Hash } from './hashUtils';
import { computeByteMatchPercentage } from './hashUtils';

export async function decompressBrotli(file, originalBuffer = null) {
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
  const originalHash = originalBuffer ? await computeSHA256Hash(originalBuffer) : null;
  const hashMatch = originalHash ? originalHash === decompressedHash : null;

  const matchPercentage = originalBuffer
    ? computeByteMatchPercentage(originalBuffer, outputData.buffer)
    : null;

  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  const durationSec = (endTime - startTime) / 1000;
  const decompressionSpeed = (outputData.length / 1024 / 1024) / durationSec; 

  return {
    decompressedSize: outputData.length,
    // decompressionTime: (endTime - startTime) / 1000,
    decompressionTime: durationSec,
    decompressionSpeed,
    memoryUsageBytes: buffer.byteLength + outputData.length,
    decompressedHash,
    hashMatch,
    matchPercentage: matchPercentage?.toFixed(2),
    blob,
    downloadUrl,
  };
}

export async function decompressZstd(file, originalBuffer = null) {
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
  const originalHash = originalBuffer ? await computeSHA256Hash(originalBuffer) : null;
  const hashMatch = originalHash ? originalHash === decompressedHash : null;

  const matchPercentage = originalBuffer
    ? computeByteMatchPercentage(originalBuffer, outputData.buffer)
    : null;

  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  const durationSec = (endTime - startTime) / 1000;
  const decompressionSpeed = (outputData.length / 1024 / 1024) / durationSec;

  return {
    decompressedSize: outputData.length,
    // decompressionTime: (endTime - startTime) / 1000,
    decompressionTime: durationSec,
    decompressionSpeed,
    memoryUsageBytes: buffer.byteLength + outputData.length,
    decompressedHash,
    hashMatch,
    matchPercentage: matchPercentage?.toFixed(2),
    blob,
    downloadUrl,
  };
}


