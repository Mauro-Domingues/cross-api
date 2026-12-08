import { BaseRegister } from '#tools/lastModification/base';

export class CreateRegister extends BaseRegister {
  public constructor(private readonly command: Array<string> | undefined) {
    super();
  }

  public execute(): void {
    if (
      this.fileManager.checkIfExistsSync([
        this.basePath,
        'commands',
        'commands.log',
      ])
    ) {
      this.fileManager.truncateFileSync([
        this.basePath,
        'commands',
        'commands.log',
      ]);
    } else {
      this.fileManager.checkAndCreateMultiDirSync([
        [this.basePath, 'commands'],
      ]);
    }

    return this.fileManager.createFileSync(
      [this.basePath, 'commands', 'commands.log'],
      String(this.command),
    );
  }
}
