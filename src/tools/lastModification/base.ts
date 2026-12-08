import { EnglishMessages } from '#templates/assets/enUs';
import { FileManager } from '#tools/fileManager';

export class BaseRegister {
  protected readonly fileManager: FileManager;
  protected readonly messagesPath: Array<string>;
  protected readonly basePath: string;

  public constructor() {
    this.fileManager = FileManager.getInstance();
    this.basePath = this.fileManager.resolvePath(['.cross']);
    this.messagesPath = [this.basePath, 'messages.json'];
    this.constructBase();
  }

  private migrateBase(): void {
    const legacyPath = [this.basePath, 'messages', 'messages.json'];

    if (!this.fileManager.checkIfExistsSync(legacyPath)) return;

    this.fileManager.createFileSync(
      this.messagesPath,
      this.fileManager.readFileSync(legacyPath),
    );
    this.fileManager.removeDir([this.basePath, 'messages']);
  }

  private constructBase(): void {
    this.fileManager.checkAndCreateMultiDirSync([[this.basePath]]);
    this.migrateBase();

    if (this.fileManager.checkIfExistsSync(this.messagesPath)) return;

    this.fileManager.createFileSync(
      this.messagesPath,
      JSON.stringify(new EnglishMessages().execute(), null, 2),
    );
  }
}
