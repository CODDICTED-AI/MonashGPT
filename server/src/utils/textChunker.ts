// 文本分块工具
export interface TextChunk {
  text: string;
  chunkIndex: number;
  startIndex: number;
  endIndex: number;
  metadata?: Record<string, any>;
}

export const chunkText = (
  text: string,
  chunkSize: number = 1000,
  overlap: number = 200
): TextChunk[] => {
  const chunks: TextChunk[] = [];
  
  if (text.length <= chunkSize) {
    return [{
      text,
      chunkIndex: 0,
      startIndex: 0,
      endIndex: text.length
    }];
  }

  let startIndex = 0;
  let chunkIndex = 0;

  while (startIndex < text.length) {
    const endIndex = Math.min(startIndex + chunkSize, text.length);
    let chunkText = text.substring(startIndex, endIndex);

    // 如果不在文档末尾，尝试在最后一个完整句子处分割
    if (endIndex < text.length) {
      const lastPeriod = chunkText.lastIndexOf('.');
      const lastNewline = chunkText.lastIndexOf('\n');
      const lastSpace = chunkText.lastIndexOf(' ');

      let splitPoint = Math.max(lastPeriod, lastNewline, lastSpace);
      
      if (splitPoint > chunkSize * 0.5) { // 确保没有过度分割
        chunkText = chunkText.substring(0, splitPoint + 1);
      }
    }

    chunks.push({
      text: chunkText.trim(),
      chunkIndex: chunkIndex,
      startIndex,
      endIndex: startIndex + chunkText.length
    });

    // 移动到下一个块（考虑重叠）
    startIndex += chunkSize - overlap;
    chunkIndex++;
  }

  return chunks;
};

