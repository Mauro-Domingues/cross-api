export class CreateS3Storage {
  public execute(): string {
    return `import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getType } from 'mime';
import { createReadStream, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { storageConfig } from '@config/storage';
import { AppError } from '@shared/errors/AppError';
import type { IStorageProvider } from '../models/IStorageProvider';

export class S3Provider implements IStorageProvider {
  private readonly client: S3Client;

  public constructor() {
    this.client = new S3Client({
      credentials: {
        accessKeyId: storageConfig.config.s3.user,
        secretAccessKey: storageConfig.config.s3.password,
      },
      region: storageConfig.config.s3.region,
    });
  }

  public async saveFile(file: string, folder?: string): Promise<string> {
    const key = folder ? \`\${folder}/\${file}\` : file;
    const originalPath = resolve(storageConfig.config.tmpFolder, file);

    const contentType = getType(originalPath);

    if (!contentType) {
      throw new AppError('FILE_NOT_FOUND', 'File not found', 404);
    }

    const fileStream = createReadStream(originalPath);

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: storageConfig.config.s3.bucket,
          Key: key,
          Body: fileStream,
          ContentType: contentType,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
    } finally {
      unlinkSync(originalPath);
    }

    return key;
  }

  public async deleteFile(file: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: storageConfig.config.s3.bucket,
        Key: file,
      }),
    );
  }
}
`;
  }
}
