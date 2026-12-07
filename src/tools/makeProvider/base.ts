import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import type { IMultiFileDTO } from '#interfaces/IMultiFileDTO';
import { CreateContainerIndex } from '#templates/index/container';
import { CreateBaseConfig } from '#templates/utils/baseConfig';
import { FileManager } from '#tools/fileManager';

export abstract class BaseProvider {
  private readonly createContainerIndex: CreateContainerIndex;
  private readonly createBaseConfig: CreateBaseConfig;
  protected readonly fileManager: FileManager;
  protected readonly basePath: string;

  public constructor(
    private readonly fatherNames:
      | Pick<IModuleNameDTO, 'pluralLowerModuleName'>
      | undefined,
  ) {
    this.createContainerIndex = new CreateContainerIndex();
    this.createBaseConfig = new CreateBaseConfig();
    this.fileManager = FileManager.getInstance();
    if (this.fatherNames) {
      this.basePath = this.fileManager.resolvePath([
        'src',
        'modules',
        this.fatherNames.pluralLowerModuleName,
        'providers',
      ]);
    } else {
      this.basePath = this.fileManager.resolvePath([
        'src',
        'shared',
        'container',
        'providers',
      ]);
    }
  }

  protected abstract createInfra(): void;

  protected abstract createConfig(): IMultiFileDTO;

  protected abstract createJobs?(): Array<IMultiFileDTO>;

  protected abstract createDtos?(): Array<IMultiFileDTO>;

  protected abstract createFake(): IMultiFileDTO;

  protected abstract createImplementations(): Array<IMultiFileDTO>;

  protected abstract createModel(): IMultiFileDTO;

  protected abstract createInjection(): IMultiFileDTO;

  private createBaseInfra(): void {
    return this.fileManager.checkAndCreateMultiDirSync([
      ['src', 'config'],
      ['src', 'shared', 'container'],
      ['src', 'utils'],
      [this.basePath],
    ]);
  }

  private createBaseConfigFile(): void {
    if (
      !this.fileManager.checkIfExistsSync(['src', 'utils', 'baseConfig.ts'])
    ) {
      this.fileManager.createFileSync(
        ['src', 'utils', 'baseConfig.ts'],
        this.createBaseConfig.execute(),
      );
    }
  }

  private createBaseIndex(): void {
    if (
      !this.fileManager.checkIfExistsSync([
        'src',
        'shared',
        'container',
        'index.ts',
      ])
    ) {
      this.fileManager.createFileSync(
        ['src', 'shared', 'container', 'index.ts'],
        this.createContainerIndex.execute(),
      );
    }
  }

  private createBaseDependentIndex(): void {
    if (this.fatherNames) {
      if (!this.fileManager.checkIfExistsSync([this.basePath, 'index.ts'])) {
        this.fileManager.createFileSync([this.basePath, 'index.ts'], '');
      }
      this.fileManager.createFileSync(
        ['src', 'shared', 'container', 'index.ts'],
        `import '@modules/${this.fatherNames.pluralLowerModuleName}/providers';`,
      );
    }
  }

  public execute(): void {
    this.createBaseInfra();
    this.createInfra();

    this.createBaseConfigFile();
    this.createBaseIndex();
    if (this.fatherNames) {
      this.createBaseDependentIndex();
    }

    return this.fileManager.checkAndCreateMultiFile([
      this.createConfig(),
      ...(this.createJobs ? this.createJobs() : []),
      ...(this.createDtos ? this.createDtos() : []),
      this.createFake(),
      ...this.createImplementations(),
      this.createModel(),
      this.createInjection(),
    ]);
  }
}
