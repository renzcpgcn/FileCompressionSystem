// HuffmanNode class represents a node in the Huffman tree
export class HuffmanNode {
  constructor(byte = null, freq = 0, left = null, right = null) {
    this.byte = byte;       // Byte or token string
    this.freq = freq;       // Frequency of occurrence
    this.left = left;       // Left child
    this.right = right;     // Right child
  }
}

// Builds a Huffman tree from a frequency map
export function buildHuffmanTree(freqMap) {
  const nodes = Array.from(freqMap.entries()).map(
    ([byte, freq]) => new HuffmanNode(byte, freq)
  );

  while (nodes.length > 1) {
    nodes.sort((a, b) => a.freq - b.freq);
    const left = nodes.shift();
    const right = nodes.shift();
    nodes.push(new HuffmanNode(null, left.freq + right.freq, left, right));
  }

  return nodes[0]; // Root node
}

// Recursively builds a code map from the Huffman tree
export function buildCodeMap(node, prefix = "", codeMap = {}) {
  if (!node) return;
  if (node.byte !== null) {
    codeMap[node.byte] = prefix;
  } else {
    buildCodeMap(node.left, prefix + "0", codeMap);
    buildCodeMap(node.right, prefix + "1", codeMap);
  }
  return codeMap;
}

// Converts a bit string to a Uint8Array
export function bitStringToUint8Array(bitStr) {
  const length = Math.ceil(bitStr.length / 8);
  const result = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    let byte = 0;
    for (let bit = 0; bit < 8; bit++) {
      const idx = i * 8 + bit;
      if (idx < bitStr.length && bitStr[idx] === "1") {
        byte |= 1 << (7 - bit);
      }
    }
    result[i] = byte;
  }
  return result;
}

// Serializes a Huffman tree into a flat array (preorder traversal)
export function serializeTree(node, arr = []) {
  if (!node) return;
  if (node.byte !== null) {
    arr.push(1);
    arr.push(node.byte.length);
    for (let i = 0; i < node.byte.length; i++) {
      arr.push(node.byte.charCodeAt(i));
    }
  } else {
    arr.push(0);
    serializeTree(node.left, arr);
    serializeTree(node.right, arr);
  }
  return arr;
}


function tokenizeBrotli(chunk, useDict = true, useLZ77 = true) {
  const tokens = [];
  let pos = 0;

  while (pos < chunk.length) {
    let matched = false;

    if (useDict) {
      for (const [word, code] of staticDict.entries()) {
        if (chunk.startsWith(word, pos)) {
          tokens.push(code);
          pos += word.length;
          matched = true;
          break;
        }
      }
    }

    if (!matched && useLZ77) {
      const matchTokens = findLZ77Matches(chunk.slice(pos));
      tokens.push(...matchTokens);
      break; 
    }

    if (!matched && !useLZ77) {
      tokens.push(`L:${chunk[pos]}`);
      pos++;
    }
  }

  return tokens;
}


// Meta-block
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
    const tokens = tokenizeBrotli(chunk, true, true); // enable both dictionary and LZ77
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
    compressionTime: durationSec,
    compressionSpeed,
    originalHash,
    blob,
    downloadUrl,
    compressionLevel: compressionLevel
  };
}




export function findLZ77Matches(dataStr, windowSize = 128) {
  const tokens = [];
  let pos = 0;
  while (pos < dataStr.length) {
    let match = null;
    for (let i = Math.max(0, pos - windowSize); i < pos; i++) {
      let length = 0;
      while (
        pos + length < dataStr.length &&
        dataStr[i + length] === dataStr[pos + length]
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
      tokens.push(`L:${dataStr[pos]}`);
      pos++;
    }
  }
  return tokens;
}


export function encodeFSE(tokens) {
  const freqMap = new Map();
  for (const token of tokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  const sorted = [...freqMap.entries()].sort((a, b) => b[1] - a[1]);
  const codeMap = new Map();
  sorted.forEach(([token], i) => {
    codeMap.set(token, i.toString(2).padStart(3, '0')); // simulate short binary codes
  });

  const bitStr = tokens.map(t => codeMap.get(t)).join("");
  const compressedData = bitStringToUint8Array(bitStr);

  return { compressedData, codeMap };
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
      tokens.push(`M:${match.length}:${match.offset}`); // ✅ fixed
      pos += match.length;
    } else {
      tokens.push(`L:${data[pos]}`); // ✅ fixed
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

  const { compressedData, codeMap } = encodeFSE(tokens);

  const codeMapObj = Object.fromEntries(codeMap);
  const codeMapJson = JSON.stringify(codeMapObj);
  const codeMapBytes = new TextEncoder().encode(codeMapJson);

  const header = new Uint8Array(4);
  header.set([
    (codeMapBytes.length >> 24) & 0xff,
    (codeMapBytes.length >> 16) & 0xff,
    (codeMapBytes.length >> 8) & 0xff,
    codeMapBytes.length & 0xff,
  ]);

  const combined = new Uint8Array(header.length + codeMapBytes.length + compressedData.length);
  combined.set(header);
  combined.set(codeMapBytes, header.length);
  combined.set(compressedData, header.length + codeMapBytes.length);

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
    compressionTime: durationSec,
    compressionSpeed,
    originalHash,
    blob,
    downloadUrl,
  };
}