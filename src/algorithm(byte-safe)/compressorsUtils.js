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
  // Convert frequency map to array of nodes
  const nodes = Array.from(freqMap.entries()).map(
    ([byte, freq]) => new HuffmanNode(byte, freq)
  );

  // Sort nodes and build the tree
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.freq - b.freq);
    // Combine two lowest frequency nodes left and right
    const left = nodes.shift();
    const right = nodes.shift();
    // Create new parent node and push back to nodes array
    nodes.push(new HuffmanNode(null, left.freq + right.freq, left, right));
  }

  // Return the root node
  return nodes[0];

  //Continue building the tree until only one node remains

}


// Recursively builds a code map from the Huffman tree
export function buildCodeMap(node, prefix = "", codeMap = {}) {
  // Base case: if node is null, return 
  if (!node) return;
  // If leaf node, assign code to byte/token otherwise traverse left and right
  if (node.byte !== null) {
    codeMap[node.byte] = prefix;
  } else {
    buildCodeMap(node.left, prefix + "0", codeMap);
    buildCodeMap(node.right, prefix + "1", codeMap);
  }
  // Return the completed code map of byte/token to binary code
  return codeMap;
}

// Converts a bit string to a Uint8Array
export function bitStringToUint8Array(bitStr) {
  // Calculate length of resulting Uint8Array
  const length = Math.ceil(bitStr.length / 8);
  // Create Uint8Array of calculated length
  const result = new Uint8Array(length);

  // Iterate over each byte
  for (let i = 0; i < length; i++) {
    let byte = 0;
    // Build byte from 8 bits
    for (let bit = 0; bit < 8; bit++) {
      const idx = i * 8 + bit;
      // Set bit if it exists in bitStr
      if (idx < bitStr.length && bitStr[idx] === "1") {
        byte |= 1 << (7 - bit);
      }
    }
    // Assign constructed byte to result array
    result[i] = byte;
  }
  // Return the final Uint8Array
  return result;
}

// Serializes a Huffman tree into a flat array (preorder traversal)
export function serializeTree(node, arr = []) {
  // Base case: if node is null, return
  if (!node) return;
  // If leaf node, store byte/token otherwise traverse left and right
  if (node.byte !== null) {
    arr.push(1);
    arr.push(node.byte.length);
    // Store each character of the byte/token
    for (let i = 0; i < node.byte.length; i++) {
      arr.push(node.byte.charCodeAt(i));
    }
  } else {
    arr.push(0);
    // Traverse left and right children
    serializeTree(node.left, arr);
    serializeTree(node.right, arr);
  }
  // Return the serialized array
  return arr;
}

// // Implements a LZ77 tokenization algorithm
// export function findLZ77Matches(dataStr, windowSize = 128) {
//   // Token array to hold LZ77 tokens
//   const tokens = [];
//   // Current position in data string
//   let pos = 0;

//   // Iterate through the data string
//   while (pos < dataStr.length) {
//     let match = null;
    
//     // Search for longest match in the sliding window
//     for (let i = Math.max(0, pos - windowSize); i < pos; i++) {
//       let length = 0;
//       // Extend match length while characters match
//       while (
//         pos + length < dataStr.length &&
//         dataStr[i + length] === dataStr[pos + length]
//       ) {
//         length++;
//       }
//       // Update match if longer match found
//       if (length >= 3 && (!match || length > match.length)) {
//         match = { offset: pos - i, length };
//       }
//     }
//     // If match found, add match token otherwise add literal token
//     if (match) {
//       // Add match token in format M:length:offset otherwise add literal token
//       tokens.push(`M:${match.length}:${match.offset}`);
//       pos += match.length;
//     } else {
//       tokens.push(`L:${dataStr[pos]}`);
//       pos++;
//     }
//   }
//   // Return the array of tokens
//   return tokens;
// }
// Byte-safe LZ77: find the best match at current position
// Byte-safe LZ77 (used by Brotli byte tokenizer)
export function findLZ77MatchesBytes(data, windowSize = 128, startPos = 0) {
  const tokens = [];
  let pos = startPos;

  let match = null;
  for (let i = Math.max(0, pos - windowSize); i < pos; i++) {
    let length = 0;
    while (pos + length < data.length && data[i + length] === data[pos + length]) {
      length++;
    }
    if (length >= 3 && (!match || length > match.length)) {
      match = { offset: pos - i, length };
    }
  }
  if (match) {
    tokens.push(`M:${match.length}:${match.offset}`);
  } else {
    tokens.push(`L:${data[pos]}`);
  }
  return tokens;
}




// Encodes tokens using a simplified FSE approach
export function encodeFSE(tokens) {
  // Build frequency map of tokens
  const freqMap = new Map();
  for (const token of tokens) {
    freqMap.set(token, (freqMap.get(token) || 0) + 1);
  }

  // Sort tokens by frequency and build code map
  const sorted = [...freqMap.entries()].sort((a, b) => b[1] - a[1]);

  // Calculate bit width needed for all unique tokens
  const bitWidth = Math.ceil(Math.log2(sorted.length));

  const codeMap = new Map();
  sorted.forEach(([token], i) => {
    codeMap.set(token, i.toString(2).padStart(bitWidth, '0'));
  });

  // Convert tokens to bit string using code map
  const bitStr = tokens.map(t => codeMap.get(t)).join("");
  const compressedData = bitStringToUint8Array(bitStr);

  // Return compressed data, code map, bitWidth, and tokenCount
  return { compressedData, codeMap, bitWidth, tokenCount: tokens.length };
}