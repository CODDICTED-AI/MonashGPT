import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';

export interface ParsedDocument {
  text: string;
  metadata: {
    fileType: string;
    fileSize: number;
    pages?: number;
  };
}

// 解析文档并提取文本内容
export const parseDocument = async (
  filePath: string,
  fileType: string
): Promise<ParsedDocument> => {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    
    switch (fileType) {
      case 'application/pdf':
        return await parsePDF(fileBuffer);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'application/msword':
        return await parseDOCX(fileBuffer);

      case 'text/plain':
      case 'text/markdown':
        return parseText(fileBuffer);

      default:
        throw new Error(`不支持的文件类型: ${fileType}`);
    }
  } catch (error) {
    console.error('Parse document error:', error);
    throw error;
  }
};

// 解析PDF
const parsePDF = async (buffer: Buffer): Promise<ParsedDocument> => {
  try {
    const data = await (pdf as any)(buffer);
    return {
      text: data.text,
      metadata: {
        fileType: 'application/pdf',
        fileSize: buffer.length,
        pages: data.numpages
      }
    };
  } catch (error) {
    console.error('Parse PDF error:', error);
    throw new Error('PDF解析失败');
  }
};

// 解析DOCX
const parseDOCX = async (buffer: Buffer): Promise<ParsedDocument> => {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value,
      metadata: {
        fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        fileSize: buffer.length
      }
    };
  } catch (error) {
    console.error('Parse DOCX error:', error);
    throw new Error('DOCX解析失败');
  }
};

// 解析纯文本
const parseText = (buffer: Buffer): ParsedDocument => {
  return {
    text: buffer.toString('utf-8'),
    metadata: {
      fileType: 'text/plain',
      fileSize: buffer.length
    }
  };
};

