import { BaseRegister } from '#tools/lastModification/base';

export class CreateRegister extends BaseRegister {
  public constructor(private readonly command: Array<string> | undefined) {
    super();
  }

  public execute(): void {
    this.fileManager.truncateFileSync([
      this.basePath,
      'commands',
      'commands.log',
    ]);

    return this.fileManager.createFileSync(
      [this.basePath, 'commands', 'commands.log'],
      String(this.command),
    );
  }
}
