import { HuffmanNode, buildHuffmanTree, buildCodeMap, bitStringToUint8Array, serializeTree, findLZ77Matches } from "./compressorsUtils";
import { computeSHA256Hash } from './hashUtils';
// Static dictionary (simplified)
const staticDict = new Map([
  ["the", "D:0"],
  ["and", "D:1"],
  ["compression", "D:2"],
  ["data", "D:3"],
]);

function applyStaticDictionary(dataStr) {
  const tokens = [];
  let pos = 0;
  while (pos < dataStr.length) {
    let matched = false;
    for (const [word, code] of staticDict.entries()) {
      if (dataStr.startsWith(word, pos)) {
        tokens.push(code);
        pos += word.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      tokens.push(`L:${dataStr[pos]}`);
      pos++;
    }
  }
  return tokens;
}

// Meta-block simulation
function chunkData(data, chunkSize = 1024) {
  const chunks = [];
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(data.slice(i, i + chunkSize));
  }
  return chunks;
}

export async function compressBrotli(file, compressionLevel = 1) {
  const startTime = performance.now();
  const buffer = await file.arrayBuffer();
  const originalHash = await computeSHA256Hash(buffer);
  const data = new Uint8Array(buffer);
  const dataStr = Array.from(data).map(b => String.fromCharCode(b)).join("");

  const chunkSize = 256 + Math.floor(((compressionLevel - 1) / 10) * (4096 - 256));
  const chunks = chunkData(dataStr, chunkSize);
  const allTokens = [];

  for (const chunk of chunks) {
    const tokens = applyStaticDictionary(chunk);
    allTokens.push(...tokens);
  }

  const freqMap = new Map();
  for (const token of allTokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  const tree = buildHuffmanTree(freqMap);
  const codeMap = buildCodeMap(tree);
  const bitStr = allTokens.map(t => codeMap[t]).join("");
  const compressedData = bitStringToUint8Array(bitStr);
  const treeArr = serializeTree(tree);
  const treeData = new Uint8Array(treeArr);

  const combined = new Uint8Array(treeData.length + compressedData.length + 4);
  combined.set([
    (treeData.length >> 24) & 0xff,
    (treeData.length >> 16) & 0xff,
    (treeData.length >> 8) & 0xff,
    treeData.length & 0xff,
  ]);
  combined.set(treeData, 4);
  combined.set(compressedData, 4 + treeData.length);

  const blob = new Blob([combined], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  const durationSec = (endTime - startTime) / 1000;
  const compressionSpeed = (file.size / 1024 / 1024) / durationSec;



  return {
    originalSize: file.size,
    compressedSize: combined.length,
    compressionRatio: combined.length / file.size,
    memoryUsageBytes: file.size + combined.length,
    // compressionTime: (endTime - startTime) / 1000,
    compressionTime: durationSec,
    compressionSpeed,
    originalHash,
    blob,
    downloadUrl,
    compressionLevel: compressionLevel
  };
}


function zstdTokenize(data, windowSize = 128) {
  const tokens = [];
  let pos = 0;
  while (pos < data.length) {
    let match = null;
    for (let i = Math.max(0, pos - windowSize); i < pos; i++) {
      let length = 0;
      while (
        pos + length < data.length &&
        data[i + length] === data[pos + length]
      ) {
        length++;
      }
      if (length >= 3 && (!match || length > match.length)) {
        match = { offset: pos - i, length };
      }
    }
    if (match) {
      tokens.push(`M:${match.length}:${match.offset}`);
      pos += match.length;
    } else {
      tokens.push(`L:${data[pos]}`);
      pos++;
    }
  }
  return tokens;
}

export async function compressZstd(file, compressionLevel = 1) {
  const startTime = performance.now();
  const buffer = await file.arrayBuffer();
  const originalHash = await computeSHA256Hash(buffer);
  const data = new Uint8Array(buffer);

  const windowSize = 64 + Math.floor(((compressionLevel - 1) / 21) * (2048 - 64));
  const tokens = zstdTokenize(data, windowSize);

  const freqMap = new Map();
  for (const token of tokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  const tree = buildHuffmanTree(freqMap);
  const codeMap = buildCodeMap(tree);
  const bitStr = tokens.map(t => codeMap[t]).join("");
  const compressedData = bitStringToUint8Array(bitStr);
  const treeArr = serializeTree(tree);
  const treeData = new Uint8Array(treeArr);

  const combined = new Uint8Array(treeData.length + compressedData.length + 4);
  combined.set([
    (treeData.length >> 24) & 0xff,
    (treeData.length >> 16) & 0xff,
    (treeData.length >> 8) & 0xff,
    treeData.length & 0xff,
  ]);
  combined.set(treeData, 4);
  combined.set(compressedData, 4 + treeData.length);

  const blob = new Blob([combined], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);
  const endTime = performance.now();

  const durationSec = (endTime - startTime) / 1000;
  const compressionSpeed = (file.size / 1024 / 1024) / durationSec;

  return {
    originalSize: file.size,
    compressedSize: combined.length,
    compressionRatio: combined.length / file.size,
    memoryUsageBytes: file.size + combined.length,
    // compressionTime: (endTime - startTime) / 1000,
    compressionTime: durationSec,
    compressionSpeed,
    originalHash,
    blob,
    downloadUrl,
  };
}

