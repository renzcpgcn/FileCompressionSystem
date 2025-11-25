import { buildHuffmanTree, buildCodeMap, bitStringToUint8Array, serializeTree, findLZ77MatchesBytes, encodeFSE } from "./compressorsUtils";
import { computeSHA256Hash } from './hashUtils';

// Simplified static dictionary with common words
const staticDict = new Map([
  ["the", "D:0"],
  ["and", "D:1"],
  ["compression", "D:2"],
  ["data", "D:3"],
  ["file", "D:4"]
]);

// Meta-block
function chunkData(data, chunkSize) {
  const chunks = [];
  for (let i = 0; i < data.length; i += chunkSize) {
    chunks.push(data.slice(i, i + chunkSize));
  }
  return chunks;
}


// Tokenization with static dictionary and LZ77 (byte-safe)
function tokenizeBrotli(chunk, useDict, useLZ77) {
  const tokens = [];
  let pos = 0;

  // Build byte-based dictionary (optional, useful for ASCII text)
  const dictBytes = useDict
    ? Array.from(staticDict.entries()).map(([word, code]) => ({
        code,
        bytes: new TextEncoder().encode(word), // byte sequence of the word
      }))
    : [];

  while (pos < chunk.length) {
    let matched = false;

    // Try static dictionary (byte sequence match)
    if (useDict) {
      for (const { code, bytes } of dictBytes) {
        if (pos + bytes.length <= chunk.length) {
          let ok = true;
          for (let i = 0; i < bytes.length; i++) {
            if (chunk[pos + i] !== bytes[i]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            tokens.push(code);
            pos += bytes.length;
            matched = true;
            break;
          }
        }
      }
    }

    // LZ77 on bytes if no dict match
    if (!matched && useLZ77) {
      const matchTokens = findLZ77MatchesBytes(chunk, pos); // returns either M:len:off or L:byte for current pos
      const t = matchTokens[0];
      tokens.push(t);
      // Advance by match length or 1 (literal)
      if (t.startsWith("M:")) {
        const [, lenStr] = t.split(":");
        pos += parseInt(lenStr);
      } else {
        pos += 1;
      }
      continue;
    }

    // Fallback literal (byte)
    if (!matched && !useLZ77) {
      tokens.push(`L:${chunk[pos]}`);
      pos++;
    }
  }

  return tokens;
}

// // Tokenization with static dictionary and LZ77
// function tokenizeBrotli(chunk, useDict, useLZ77) {
//   const tokens = [];
//   let pos = 0;

//   while (pos < chunk.length) {
//     let matched = false;

//     // Check static dictionary and apply if matched
//     if (useDict) {
//       // Check for dictionary words at current position
//       for (const [word, code] of staticDict.entries()) {
//         // If word matches at current position, add token and move position
//         if (chunk.startsWith(word, pos)) {
//           tokens.push(code);
//           pos += word.length;
//           matched = true;
//           break;
//         }
//       }
//     }

//     // If no dictionary match, try LZ77 matching
//     if (!matched && useLZ77) {
//       // Find LZ77 matches from current position and add tokens
//       const matchTokens = findLZ77Matches(chunk.slice(pos)); 
//       tokens.push(...matchTokens); 
//       break; // Exit after LZ77 to avoid double processing
//     }

//     // If no matches, add literal token for current character
//     if (!matched && !useLZ77) {
//       tokens.push(`L:${chunk[pos]}`);
//       pos++;
//     }
//   }

//   return tokens;
// }



// Compression function for Brotli algorithm
export async function compressBrotli(file, compressionLevel = 1) {
  // Record start time
  const startTime = performance.now();
  // Read file as ArrayBuffer and compute original hash
  const buffer = await file.arrayBuffer();
  const originalHash = await computeSHA256Hash(buffer);
  // // Convert buffer to string for processing
  // const data = new Uint8Array(buffer);
  // const dataStr = Array.from(data).map(b => String.fromCharCode(b)).join("");
  // Work directly on raw bytes
  const data = new Uint8Array(buffer);

  // Determine chunk size based on compression level
  const chunkSize = 256 + Math.floor(((compressionLevel - 1) / 10) * (4096 - 256));

  // // Chunk data into manageable pieces
  // const chunks = chunkData(dataStr, chunkSize);
  // Chunk raw bytes
  const chunks = chunkData(data, chunkSize);

  // Collect all tokens from chunks
  const allTokens = [];
  // Run tokenization on each chunk
  for (const chunk of chunks) {
    const tokens = tokenizeBrotli(chunk, true, true); // enable both dictionary and LZ77
    allTokens.push(...tokens); 
  }

  // Build frequency map for Huffman coding
  const freqMap = new Map();
  // Count token frequencies for Huffman tree
  for (const token of allTokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  // Build Huffman tree and code map from frequencies for encoding
  const tree = buildHuffmanTree(freqMap);
  const codeMap = buildCodeMap(tree);

  // Encode all tokens into bit string using Huffman codes
  const bitStr = allTokens.map(t => codeMap[t]).join("");
  const compressedData = bitStringToUint8Array(bitStr);

  // Serialize Huffman tree for storage with compressed data
  const treeArr = serializeTree(tree);
  const treeData = new Uint8Array(treeArr);


 // Encode original filename for restoration
 const nameBytes = new TextEncoder().encode(file.name);
 const nameLen = nameBytes.length;
 const nameLenHeader = new Uint8Array(4);
 nameLenHeader[0] = (nameLen >> 24) & 0xff;
 nameLenHeader[1] = (nameLen >> 16) & 0xff;
 nameLenHeader[2] = (nameLen >> 8) & 0xff;
 nameLenHeader[3] = nameLen & 0xff;

  // // Combine tree data and compressed data into final output
  // const combined = new Uint8Array(treeData.length + compressedData.length + 4);
  // Combine: [treeLen(4)][treeData][nameLen(4)][nameBytes][compressedData]
  const combined = new Uint8Array(4 + treeData.length + 4 + nameBytes.length + compressedData.length);


  // Set tree length header
  combined.set([
    (treeData.length >> 24) & 0xff,
    (treeData.length >> 16) & 0xff,
    (treeData.length >> 8) & 0xff,
    treeData.length & 0xff,
  ]);
  // Set tree data and compressed data
  combined.set(treeData, 4);
  // Set filename length and bytes
  combined.set(nameLenHeader, 4 + treeData.length);
  combined.set(nameBytes, 8 + treeData.length);

  // combined.set(compressedData, 4 + treeData.length);

  // Set compressed data
  combined.set(compressedData, 8 + treeData.length + nameBytes.length);

  // Create Blob and download URL for compressed file
  const blob = new Blob([combined], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);

  // Record end time and compute duration
  const endTime = performance.now();
  const durationSec = (endTime - startTime) / 1000;

  // Calculate compression speed in MB/s
  const compressionSpeed = (file.size / 1024 / 1024) / durationSec;

  // Return compression statistics and data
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


// Tokenization function for Zstd algorithm
function zstdTokenize(data, windowSize = 128) {
  const tokens = [];
  let pos = 0;
  // Iterate through data and find matches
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


// Compression function for Zstd algorithm
export async function compressZstd(file, compressionLevel = 1) {
  // Record start time
  const startTime = performance.now();
  // Read file as ArrayBuffer and compute original hash
  const buffer = await file.arrayBuffer();
  const originalHash = await computeSHA256Hash(buffer);

  // Convert buffer to Uint8Array for processing
  const data = new Uint8Array(buffer);
  // Determine window size based on compression level
  const windowSize = 64 + Math.floor(((compressionLevel - 1) / 21) * (2048 - 64));
  const tokens = zstdTokenize(data, windowSize);
  console.log("TOKENS(pre-FSE):", tokens.slice(0, 50));

  // Encode tokens using Finite State Entropy (FSE) encoding
  const { compressedData, codeMap, bitWidth, tokenCount  } = encodeFSE(tokens);

  // Serialize code map for storage with compressed data
  const codeMapObj = Object.fromEntries(codeMap);
  const codeMapJson = JSON.stringify(codeMapObj);
  const codeMapBytes = new TextEncoder().encode(codeMapJson);

 // Create header with code map length, bitWidth, and tokenCount
  const header = new Uint8Array(12);
  header[0] = (codeMapBytes.length >> 24) & 0xff;
  header[1] = (codeMapBytes.length >> 16) & 0xff;
  header[2] = (codeMapBytes.length >> 8) & 0xff;
  header[3] = codeMapBytes.length & 0xff;

  header[4] = (bitWidth >> 24) & 0xff;
  header[5] = (bitWidth >> 16) & 0xff;
  header[6] = (bitWidth >> 8) & 0xff;
  header[7] = bitWidth & 0xff;

  header[8] = (tokenCount >> 24) & 0xff;
  header[9] = (tokenCount >> 16) & 0xff;
  header[10] = (tokenCount >> 8) & 0xff;
  header[11] = tokenCount & 0xff;


  // Combine header, code map, and compressed data into final output
  const combined = new Uint8Array(header.length + codeMapBytes.length + compressedData.length);
  combined.set(header);
  combined.set(codeMapBytes, header.length);
  combined.set(compressedData, header.length + codeMapBytes.length);

  // Create Blob and download URL for compressed file
  const blob = new Blob([combined], { type: "application/octet-stream" });
  const downloadUrl = URL.createObjectURL(blob);

  // Record end time and compute duration
  const endTime = performance.now();
  const durationSec = (endTime - startTime) / 1000;

  // Calculate compression speed in MB/s
  const compressionSpeed = (file.size / 1024 / 1024) / durationSec;

  // Return compression statistics and data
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

