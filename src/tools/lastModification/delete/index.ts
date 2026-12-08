import type { IManifestEntryDTO } from '#interfaces/IManifestEntryDTO';
import type { IHelpDTO } from '#interfaces/IMessageDTO/IHelpDTO';
import type { IManifestDTO } from '#interfaces/ISingletonDTO/index';
import { Console } from '#tools/console';
import { CustomError } from '#tools/customError';
import { BaseRegister } from '#tools/lastModification/base';
import { Manifest } from '#tools/manifest';
import { Messages } from '#tools/messages';
import { PackageManager } from '#tools/packageManager';
import { Provider } from '#tools/provider';

export class DeleteRegister extends BaseRegister {
  private readonly helpMessages: IHelpDTO;
  private readonly manifest: IManifestDTO;
  private readonly provider: Provider;
  private readonly console: Console;

  public constructor() {
    super();
    this.helpMessages = Messages.getInstance().help;
    this.manifest = Manifest.getInstance();
    this.console = Console.getInstance();
    this.provider = new Provider();
  }

  private readCommand(): Array<string> {
    return this.fileManager
      .readFileSync([this.basePath, 'commands', 'commands.log'])
      .split(',')
      .filter(Boolean);
  }

  private restore(entries: Array<IManifestEntryDTO>): void {
    entries.forEach(entry => {
      if (entry.previous === undefined) return;

      this.fileManager.writeFileSync([entry.path], entry.previous);
    });
  }

  private discard(entries: Array<IManifestEntryDTO>): void {
    entries
      .filter(entry => entry.previous === undefined)
      .sort((left, right) => right.path.length - left.path.length)
      .forEach(entry => {
        if (!this.fileManager.checkIfExistsSync([entry.path])) return;

        if (entry.kind === 'dir') {
          this.fileManager.removeDir([entry.path]);
          return;
        }

        this.fileManager.removeFile([entry.path]);
      });
  }

  private uninstall(command: Array<string>): void {
    const [action, name] = command;

    if (action !== 'make:provider') return;

    const provider =
      this.provider.list[name as keyof typeof this.provider.list];

    if (!provider) return;

    new PackageManager(provider.dependencies, provider.devDependencies).execute(
      'uninstall',
    );
  }

  public execute(): void {
    const command = this.readCommand();
    const entries = this.manifest.read();

    if (command.length === 0 || entries.length === 0) {
      throw new CustomError({
        message: this.helpMessages.errors.notReversed,
        color: 'red',
        options: ['bold', 'breakStart', 'breakEnd'],
      });
    }

    this.manifest.stop();
    this.restore(entries);
    this.discard(entries);
    this.manifest.clear();

    this.console.execute({
      message: ['- ', this.helpMessages.description.reversed, ': ', ...command],
      color: 'yellow',
      options: ['bold'],
    });

    return this.uninstall(command);
  }
}
