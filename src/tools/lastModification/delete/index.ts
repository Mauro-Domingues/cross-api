import type { IManifestEntryDTO } from '#interfaces/IManifestEntryDTO';
import type { IManifestFileDTO } from '#interfaces/IManifestFileDTO';
import type { IHelpDTO } from '#interfaces/IMessageDTO/IHelpDTO';
import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import type { IManifestDTO } from '#interfaces/ISingletonDTO/index';
import { Concat } from '#tools/concat';
import { Console } from '#tools/console';
import { CustomError } from '#tools/customError';
import { BaseRegister } from '#tools/lastModification/base';
import { Manifest } from '#tools/manifest';
import { Messages } from '#tools/messages';
import { GetNames } from '#tools/names';
import { PackageManager } from '#tools/packageManager';
import { Provider } from '#tools/provider';

export class DeleteRegister extends BaseRegister {
  private readonly recipes: Record<
    string,
    (manifest: IManifestFileDTO) => void
  >;
  private readonly migrationPath: Array<string>;
  private readonly apiDirs: Array<Array<string>>;
  private readonly apiFiles: Array<Array<string>>;
  private readonly helpMessages: IHelpDTO;
  private readonly manifest: IManifestDTO;
  private readonly provider: Provider;
  private readonly console: Console;
  private readonly concat: Concat;

  public constructor() {
    super();
    this.helpMessages = Messages.getInstance().help;
    this.manifest = Manifest.getInstance();
    this.console = Console.getInstance();
    this.concat = Concat.getInstance();
    this.provider = new Provider();
    this.migrationPath = ['src', 'shared', 'typeorm', 'migrations'];
    this.apiDirs = [
      ['.cross'],
      ['.swc'],
      ['src'],
      ['dist'],
      ['coverage'],
      ['tmp'],
    ];
    this.apiFiles = [
      ['.dockerignore'],
      ['.editorconfig'],
      ['.env'],
      ['.env.template'],
      ['.eslintignore'],
      ['.eslintrc.json'],
      ['.gitignore'],
      ['.swcrc'],
      ['docker-compose.yml'],
      ['Dockerfile'],
      ['doc.config.ts'],
      ['jest.config.ts'],
      ['prettier.config.cjs'],
      ['tsconfig.json'],
      ['tsconfig.tsbuildinfo'],
    ];
    this.recipes = Object.freeze({
      'make:provider': (manifest: IManifestFileDTO) => {
        this.rollback(manifest.entries);
        this.deleteProvider(manifest.command);
      },
      'make:module': (manifest: IManifestFileDTO) => {
        this.rollback(manifest.entries);
        this.deleteModule(manifest.command);
      },
      'make:api': () => this.deleteApi(),
    });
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

  private rollback(entries: Array<IManifestEntryDTO>): void {
    this.restore(entries);

    return this.discard(entries);
  }

  private deleteApi(): void {
    this.fileManager.removeMultiDir(this.apiDirs);

    return this.fileManager.checkAndRemoveMultiFile(this.apiFiles);
  }

  private deleteMigrations(
    names: Pick<IModuleNameDTO, 'lowerModuleName'>,
  ): void {
    if (!this.fileManager.checkIfExistsSync(this.migrationPath)) return;

    this.fileManager.checkAndRemoveMultiFile(
      this.fileManager.filterPathSync(
        this.migrationPath,
        names.lowerModuleName,
      ),
    );
  }

  private deleteSubmodule(
    names: Omit<IModuleNameDTO, 'dbModuleName' | 'routeModuleName'>,
    fatherNames: Pick<IModuleNameDTO, 'pluralLowerModuleName'>,
  ): void {
    const basePath = this.fileManager.resolvePath([
      'src',
      'modules',
      fatherNames.pluralLowerModuleName,
    ]);

    this.fileManager.removeMultiDir(
      ['create', 'delete', 'list', 'show', 'update']
        .map(action => [
          basePath,
          'services',
          this.concat.execute(action, names.upperModuleName),
        ])
        .concat([[basePath, 'validators', names.pluralLowerModuleName]]),
    );

    return this.fileManager.checkAndRemoveMultiFile([
      [
        basePath,
        'dtos',
        this.concat.execute('I', names.upperModuleName, 'DTO.ts'),
      ],
      [basePath, 'entities', this.concat.execute(names.upperModuleName, '.ts')],
      [
        basePath,
        'repositories',
        this.concat.execute(names.pluralUpperModuleName, 'Repository.ts'),
      ],
      [
        basePath,
        'repositories',
        this.concat.execute('I', names.pluralUpperModuleName, 'Repository.ts'),
      ],
      [
        basePath,
        'repositories',
        'fakes',
        this.concat.execute(
          'Fake',
          names.pluralUpperModuleName,
          'Repository.ts',
        ),
      ],
    ]);
  }

  private deleteModule([, name, father]: Array<string>): void {
    const names = new GetNames(name).execute();
    const fatherNames = new GetNames(father).execute();

    if (!names) return;

    if (fatherNames) {
      this.deleteSubmodule(names, fatherNames);
    } else {
      this.fileManager.removeDir([
        'src',
        'modules',
        names.pluralLowerModuleName,
      ]);
      this.fileManager.checkAndRemoveMultiFile([
        [
          'src',
          'routes',
          this.concat.execute(names.lowerModuleName, 'Router.ts'),
        ],
      ]);
    }

    this.deleteMigrations(names);
  }

  private deleteProvider([, name, father]: Array<string>): void {
    const provider =
      this.provider.list[name as keyof typeof this.provider.list];

    if (!provider) return;

    const fatherNames = new GetNames(father).execute();
    const basePath = fatherNames
      ? ['src', 'modules', fatherNames.pluralLowerModuleName, 'providers']
      : ['src', 'shared', 'container', 'providers'];

    this.fileManager.removeDir(
      basePath.concat([provider.description.trimEnd()]),
    );
    this.fileManager.checkAndRemoveMultiFile([
      ['src', 'config', this.concat.execute(name, '.ts')],
    ]);
  }

  private uninstall([action, name]: Array<string>): void {
    if (action !== 'make:provider') return;

    const provider =
      this.provider.list[name as keyof typeof this.provider.list];

    if (!provider) return;

    new PackageManager(provider.dependencies, provider.devDependencies).execute(
      'uninstall',
    );
  }

  public execute(): void {
    const manifest = this.manifest.read();

    if (!manifest) {
      throw new CustomError({
        message: this.helpMessages.errors.notReversed,
        color: 'red',
        options: ['bold', 'breakStart', 'breakEnd'],
      });
    }

    const recipe = this.recipes[manifest.command[0]];

    this.manifest.stop();

    if (recipe) {
      recipe(manifest);
    } else {
      this.rollback(manifest.entries);
    }

    this.manifest.clear();

    this.console.execute({
      message: [
        '- ',
        this.helpMessages.description.reversed,
        ': ',
        manifest.command.join(' '),
      ],
      color: 'yellow',
      options: ['bold'],
    });

    return this.uninstall(manifest.command);
  }
}
