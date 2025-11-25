// HuffmanNode class for tree reconstruction
export class HuffmanNode {
  constructor(byte = null, freq = 0, left = null, right = null) {
    this.byte = byte;
    this.freq = freq;
    this.left = left;
    this.right = right;
  }
}

// Deserialize Huffman tree from serialized array (preorder traversal)
export function deserializeTree(arr, index = { value: 0 }) {
  if (index.value >= arr.length) return null;
  const flag = arr[index.value++];
  if (flag === 1) {
    const len = arr[index.value++];
    let str = "";
    for (let i = 0; i < len; i++) {
      str += String.fromCharCode(arr[index.value++]);
    }
    return new HuffmanNode(str, 0, null, null);
  } else {
    const left = deserializeTree(arr, index);
    const right = deserializeTree(arr, index);
    return new HuffmanNode(null, 0, left, right);
  }
}

// Convert Uint8Array to bit string
export function uint8ArrayToBitString(uint8Arr) {
  return Array.from(uint8Arr)
    .map(byte => byte.toString(2).padStart(8, "0"))
    .join("");
}

// Decode Huffman bit string into token strings
export function decodeHuffmanData(bitStr, tree) {
  const tokens = [];
  let node = tree;
  for (let i = 0; i < bitStr.length; i++) {
    node = bitStr[i] === "0" ? node.left : node.right;
    if (node && node.byte !== null) {
      tokens.push(node.byte);
      node = tree;
    }
  }
  return tokens;
}

// Brotli static dictionary (must match compressor)
const staticDict = new Map([
  ["D:0", "the"],
  ["D:1", "and"],
  ["D:2", "compression"],
  ["D:3", "data"],
]);

export function decodeStaticToken(token) {
  return staticDict.get(token) || "";
}

// Reconstruct original data from Brotli-style tokens
// export function reconstructBrotliTokens(tokens) {
//   let result = "";
//   for (const token of tokens) {
//     if (token.startsWith("L:")) {
//       result += token.slice(2);
//     } else if (token.startsWith("D:")) {
//       result += decodeStaticToken(token);
//     }
//   }
//   return new Uint8Array([...result].map(c => c.charCodeAt(0)));
// }
export function reconstructBrotliTokens(tokens) {
  const output = [];
  for (const token of tokens) {
    if (token.startsWith("L:")) {
      const val = parseInt(token.slice(2));
      output.push(val);
    } else if (token.startsWith("D:")) {
      const word = decodeStaticToken(token);
      const bytes = new TextEncoder().encode(word);
      for (const b of bytes) output.push(b);
    } else if (token.startsWith("M:")) {
      const [, lengthStr, offsetStr] = token.split(":");
      const length = parseInt(lengthStr);
      const offset = parseInt(offsetStr);
      const start = output.length - offset;
      for (let i = 0; i < length; i++) {
        output.push(output[start + i]);
      }
    }
  }
  return new Uint8Array(output);
}

// Reconstruct original data from Zstd-style tokens
export function reconstructZstdTokens(tokens) {
  const output = [];
  for (const token of tokens) {
    if (token.startsWith("L:")) {
      const val = parseInt(token.slice(2));
      if (!isNaN(val)) {
        output.push(val);
      } else {
        console.warn("Invalid literal token:", token);
      }
    } else if (token.startsWith("M:")) {
      const parts = token.split(":");
      if (parts.length === 3) {
        const length = parseInt(parts[1]);
        const offset = parseInt(parts[2]);
        const start = output.length - offset;
        if (!isNaN(length) && !isNaN(offset) && start >= 0) {
          for (let i = 0; i < length; i++) {
            output.push(output[start + i]);
          }
        } else {
          console.warn("Invalid match token:", token);
        }
      } else {
        console.warn("Malformed match token:", token);
      }
    } else {
      console.warn("Unknown token format:", token);
    }
  }
  return new Uint8Array(output);
}

// Decodes FSE encoded bit string back into tokens using the reverse code map
export function decodeFSE(bitStr, reverseMap, bitWidth, tokenCount) {
  const tokens = [];
  let pos = 0;

  for (let i = 0; i < tokenCount; i++) {
    const chunk = bitStr.slice(pos, pos + bitWidth);
    if (reverseMap.has(chunk)) {
      tokens.push(reverseMap.get(chunk));
    } else {
      console.warn("Unmatched bit chunk:", chunk);
      break;
    }
    pos += bitWidth;
  }

  return tokens;
}
