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
export function reconstructBrotliTokens(tokens) {
  let result = "";
  for (const token of tokens) {
    if (token.startsWith("L:")) {
      result += token.slice(2);
    } else if (token.startsWith("D:")) {
      result += decodeStaticToken(token);
    }
  }
  return new Uint8Array([...result].map(c => c.charCodeAt(0)));
}

// Reconstruct original data from Zstandard-style tokens (OG)
// export function reconstructZstdTokens(tokens) {
//   const output = [];
//   for (const token of tokens) {
//     if (token.startsWith("L:")) {
//       output.push(parseInt(token.slice(2)));
//     } else if (token.startsWith("M:")) {
//       const [_, length, offset] = token.split(":").map(Number);
//       const start = output.length - offset;
//       for (let i = 0; i < length; i++) {
//         output.push(output[start + i]);
//       }
//     }
//   }
//   return new Uint8Array(output);
// }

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


// additional utility for FSE decoding
// export function decodeFSEData(bitStr, codeMap) {
//   const reverseMap = new Map();
//   for (const [token, code] of codeMap.entries()) {
//     reverseMap.set(code, token);
//   }

//   const tokens = [];
//   let pos = 0;
//   while (pos < bitStr.length) {
//     const chunk = bitStr.slice(pos, pos + 3); // assuming 3-bit codes
//     const token = reverseMap.get(chunk);
//     if (token) tokens.push(token);
//     pos += 3;
//   }

//   return tokens;
// }

export function decodeFSE(bitStr, reverseMap) {
  const maxLen = Math.max(...[...reverseMap.keys()].map(k => k.length));
  const tokens = [];
  let pos = 0;

  while (pos < bitStr.length) {
    let matched = false;
    for (let len = 1; len <= maxLen; len++) {
      const chunk = bitStr.slice(pos, pos + len);
      if (reverseMap.has(chunk)) {
        tokens.push(reverseMap.get(chunk));
        pos += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      console.warn("Unmatched bit chunk at position", pos, ":", bitStr.slice(pos, pos + maxLen));
      break;
    }
  }

  return tokens;
}

