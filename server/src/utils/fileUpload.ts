import { uploadToS3, deleteFromS3 } from '../config/aws';
import fs from 'fs';
import path from 'path';

// 上传文件到S3并返回URL
export const uploadFileToS3 = async (
  filePath: string,
  userId: string,
  teamId?: string
): Promise<string> => {
  try {
    // 读取文件
    const fileContent = fs.readFileSync(filePath);
    
    // 生成唯一的文件名
    const originalName = path.basename(filePath);
    const ext = path.extname(originalName);
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    
    const key = teamId 
      ? `teams/${teamId}/${userId}/${timestamp}-${randomStr}${ext}`
      : `users/${userId}/${timestamp}-${randomStr}${ext}`;

    // 上传到S3
    const fileUrl = await uploadToS3(fileContent, key, 'application/octet-stream');

    // 删除临时文件
    fs.unlinkSync(filePath);

    return fileUrl;
  } catch (error) {
    console.error('Upload file to S3 error:', error);
    throw error;
  }
};

// 从S3删除文件
export const deleteFileFromS3 = async (fileUrl: string): Promise<void> => {
  try {
    // 从URL中提取key
    const urlParts = fileUrl.split('/');
    const key = urlParts.slice(3).join('/'); // 跳过 'https://bucket-name.s3.region.amazonaws.com'
    
    await deleteFromS3(key);
  } catch (error) {
    console.error('Delete file from S3 error:', error);
    throw error;
  }
};

