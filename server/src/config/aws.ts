import AWS from 'aws-sdk';
import dotenv from 'dotenv';

dotenv.config();

// 配置AWS S3
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: 'us-east-1' // 根据你的S3区域修改
});

export const s3 = new AWS.S3();

export const BUCKET_NAME = process.env.AWS_BUCKET_NAME || 'monashgpt-documents';

// 上传文件到S3
export const uploadToS3 = async (fileContent: Buffer, key: string, contentType: string): Promise<string> => {
  const params = {
    Bucket: BUCKET_NAME,
    Key: key,
    Body: fileContent,
    ContentType: contentType
  };

  try {
    const result = await s3.upload(params).promise();
    return result.Location;
  } catch (error) {
    console.error('S3 upload error:', error);
    throw error;
  }
};

// 从S3下载文件
export const downloadFromS3 = async (key: string): Promise<Buffer> => {
  const params = {
    Bucket: BUCKET_NAME,
    Key: key
  };

  try {
    const result = await s3.getObject(params).promise();
    return result.Body as Buffer;
  } catch (error) {
    console.error('S3 download error:', error);
    throw error;
  }
};

// 从S3删除文件
export const deleteFromS3 = async (key: string): Promise<void> => {
  const params = {
    Bucket: BUCKET_NAME,
    Key: key
  };

  try {
    await s3.deleteObject(params).promise();
  } catch (error) {
    console.error('S3 delete error:', error);
    throw error;
  }
};

