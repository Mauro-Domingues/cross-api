export class CreateDiskStorage {
  public execute(): string {
    return `import { existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { storageConfig } from '@config/storage';
import type { IStorageProvider } from '../models/IStorageProvider';

export class DiskProvider implements IStorageProvider {
  public constructor() {
    if (!existsSync(storageConfig.config.tmpFolder)) {
      mkdirSync(storageConfig.config.tmpFolder);
    }

    if (!existsSync(storageConfig.config.uploadsFolder)) {
      mkdirSync(storageConfig.config.uploadsFolder);
    }
  }

  public async saveFile(file: string, folder?: string): Promise<string> {
    const key = folder ? \`\${folder}/\${file}\` : file;
    const target = resolve(storageConfig.config.uploadsFolder, key);

    mkdirSync(dirname(target), { recursive: true });
    renameSync(resolve(storageConfig.config.tmpFolder, file), target);

    return key;
  }

  public async deleteFile(file: string): Promise<void> {
    unlinkSync(resolve(storageConfig.config.uploadsFolder, file));
  }
}
`;
  }
}
