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
