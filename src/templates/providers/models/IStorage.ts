export class CreateIStorage {
  public execute(): string {
    return `export interface IStorageProvider {
  saveFile(file: string, folder?: string): Promise<string>;
  deleteFile(file: string): Promise<void>;
}
`;
  }
}
