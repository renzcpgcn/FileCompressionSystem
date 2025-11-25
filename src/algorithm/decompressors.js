import {
  deserializeTree,
  uint8ArrayToBitString,
  decodeHuffmanData,
  reconstructZstdTokens,
  decodeFSE
} from './decompressorsUtils';

import { computeSHA256Hash, computeByteMatchPercentage } from './hashUtils';

// Reconstructs Brotli tokens using static dictionary and LZ77-style matches
function reconstructBrotliTokens(tokens) {
  const staticDict = new Map([
    ["D:0", "the"],
    ["D:1", "and"],
    ["D:2", "compression"],
    ["D:3", "data"],
  ]);

  // Reconstruct output from tokens
  const output = [];
  // Iterate through each token and build output accordingly
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    // Handle literal tokens
    if (token.startsWith("L:")) {
      output.push(token.slice(2));
    } else if (token.startsWith("D:")) {
      const word = staticDict.get(token);
      if (word) output.push(...word);
    } else if (token.startsWith("M:")) {
      const [, lengthStr, offsetStr] = token.split(":");
      const length = parseInt(lengthStr);
      const offset = parseInt(offsetStr);
      const start = output.length - offset;
      for (let j = 0; j < length; j++) {
        output.push(output[start + j]);
      }
    }
  }
  // Convert output array to Uint8Array
  return new Uint8Array(output.map(c => c.charCodeAt(0)));
}

// Decompresses a Brotli-compressed file
export async function decompressBrotli(file, originalBuffer = null) {
  // Record start time for performance measurement
  const startTime = performance.now();
  // Read file as ArrayBuffer and convert to Uint8Array
  const buffer = await file.arrayBuffer();
  const combined = new Uint8Array(buffer);

  // Extract tree length from first 4 bytes
  const treeLength =
    (combined[0] << 24) |
    (combined[1] << 16) |
    (combined[2] << 8) |
    combined[3];

  // Extract tree data and compressed data
  const treeData = combined.slice(4, 4 + treeLength);
  const compressedData = combined.slice(4 + treeLength);

  // Deserialize Huffman tree and decode compressed data
  const tree = deserializeTree(treeData);
  const bitStr = uint8ArrayToBitString(compressedData);
  const tokens = decodeHuffmanData(bitStr, tree);
  const outputData = reconstructBrotliTokens(tokens);

  // Compute hash and compare with original if provided
  const decompressedHash = await computeSHA256Hash(outputData.buffer);
  const originalHash = originalBuffer ? await computeSHA256Hash(originalBuffer) : null;
  const hashMatch = originalHash ? originalHash === decompressedHash : null;

  // Compute byte match percentage if original buffer is provided
  const matchPercentage = originalBuffer
    ? computeByteMatchPercentage(originalBuffer, outputData.buffer)
    : null;

  // Create Blob and download URL for decompressed file
  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  // Calculate decompression speed
  const durationSec = (endTime - startTime) / 1000;
  const decompressionSpeed = (outputData.length / 1024 / 1024) / durationSec;

  // Return decompression statistics and data
  return {
    decompressedSize: outputData.length,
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

// Decompresses a Zstd-compressed file
export async function decompressZstd(file, originalBuffer = null) {
  // Record start time for performance measurement
  const startTime = performance.now();
  // Read file as ArrayBuffer and convert to Uint8Array
  const buffer = await file.arrayBuffer();
  const combined = new Uint8Array(buffer);

  // Extract code map length from first 4 bytes
  const codeMapLength =
    (combined[0] << 24) |
    (combined[1] << 16) |
    (combined[2] << 8) |
    combined[3];

  const bitWidth =
    (combined[4] << 24) |
    (combined[5] << 16) |
    (combined[6] << 8) |
    combined[7];

  const tokenCount =
    (combined[8] << 24) |
    (combined[9] << 16) |
    (combined[10] << 8) |
    combined[11];

  // Extract code map data and compressed data
  const codeMapBytes = combined.slice(12, 12 + codeMapLength);
  const compressedData = combined.slice(12 + codeMapLength);

  // Reconstruct code map from JSON
  const codeMapJson = new TextDecoder().decode(codeMapBytes);
  const codeMapObj = JSON.parse(codeMapJson);
  const reverseMap = new Map();
  for (const [token, code] of Object.entries(codeMapObj)) {
    reverseMap.set(code, token);
  }

  // Decode compressed data using FSE decoding
  const bitStr = uint8ArrayToBitString(compressedData);
  const tokens = decodeFSE(bitStr, reverseMap, bitWidth, tokenCount);
  console.log("TOKENS(post-FSE):", tokens.slice(0, 50));
  const outputData = reconstructZstdTokens(tokens);

  // Compute hash and compare with original if provided
  const decompressedHash = await computeSHA256Hash(outputData.buffer);
  const originalHash = originalBuffer ? await computeSHA256Hash(originalBuffer) : null;
  const hashMatch = originalHash ? originalHash === decompressedHash : null;
  const matchPercentage = originalBuffer
    ? computeByteMatchPercentage(originalBuffer, outputData.buffer)
    : null;

  // Create Blob and download URL for decompressed file
  const blob = new Blob([outputData], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);

  // Record end time and compute duration
  const endTime = performance.now();
  const durationSec = (endTime - startTime) / 1000;
  const decompressionSpeed = (outputData.length / 1024 / 1024) / durationSec;
  

  // Return decompression statistics and data
  return {
    decompressedSize: outputData.length,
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


