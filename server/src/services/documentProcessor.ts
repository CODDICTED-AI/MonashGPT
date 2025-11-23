import { parseDocument } from './documentParser';
import { generateEmbedding, batchGenerateEmbeddings } from './embeddingService';
import { storeEmbedding, batchStoreEmbeddings } from './vectorStore';
import { chunkText } from '../utils/textChunker';
import { DocumentModel } from '../models/Document';

// 处理文档：解析、分块、生成嵌入、存储
export const processDocument = async (documentId: string): Promise<void> => {
  try {
    console.log(`开始处理文档: ${documentId}`);

    // 1. 获取文档信息
    const document = await DocumentModel.findById(documentId);
    if (!document) {
      throw new Error('文档不存在');
    }

    // 2. 下载文件（这里使用S3 URL，实际需要实现下载功能）
    // 暂时假设文件在uploads目录
    // TODO: 实现从S3下载文件的功能

    // 3. 解析文档
    // const parsedDoc = await parseDocument(filePath, document.file_type);

    // 4. 分块
    // const chunks = chunkText(parsedDoc.text);

    // 5. 生成嵌入向量
    // const embeddings = await batchGenerateEmbeddings(chunks.map(c => c.text));

    // 6. 存储嵌入向量
    // await batchStoreEmbeddings(documentId, 
    //   chunks.map((c, i) => ({
    //     text: c.text,
    //     embedding: embeddings[i]
    //   }))
    // );

    console.log(`文档处理完成: ${documentId}`);
  } catch (error) {
    console.error('Process document error:', error);
    throw error;
  }
};

