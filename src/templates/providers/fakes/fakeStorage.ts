export class CreateFakeStorage {
  public execute(): string {
    return `import type { IStorageProvider } from '../models/IStorageProvider';

export class FakeStorageProvider implements IStorageProvider {
  private readonly storage: Set<string> = new Set<string>();

  public async saveFile(file: string, folder?: string): Promise<string> {
    const key = folder ? \`\${folder}/\${file}\` : file;

    this.storage.add(key);

    return key;
  }

  public async deleteFile(file: string): Promise<void> {
    this.storage.delete(file);
  }
}
`;
  }
}
