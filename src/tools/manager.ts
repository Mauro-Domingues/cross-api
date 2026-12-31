import type { IManagerDTO } from '#interfaces/IManagerDTO';
import { FileManager } from '#tools/fileManager';

export class Manager {
  private readonly fileManager: FileManager;
  private readonly directivePattern: RegExp;
  private readonly managers: Array<IManagerDTO>;
  private readonly lockFiles: Array<{
    name: IManagerDTO;
    file: string;
  }>;
  private readonly runnerPatterns: Array<{
    name: IManagerDTO;
    pattern: RegExp;
  }>;

  public constructor() {
    this.fileManager = FileManager.getInstance();
    this.directivePattern = /@.*/;
    this.managers = ['yarn', 'pnpm', 'npm', 'bun', 'deno'];
    this.lockFiles = [
      { name: 'yarn', file: 'yarn.lock' },
      { name: 'pnpm', file: 'pnpm-lock.yaml' },
      { name: 'bun', file: 'bun.lock' },
      { name: 'bun', file: 'bun.lockb' },
      { name: 'deno', file: 'deno.lock' },
      { name: 'npm', file: 'package-lock.json' },
    ];
    this.runnerPatterns = [
      { name: 'yarn', pattern: /yarn/ },
      { name: 'pnpm', pattern: /pnpm/ },
      { name: 'bun', pattern: /bun/ },
      { name: 'deno', pattern: /deno/ },
      { name: 'npm', pattern: /npm|npx/ },
    ];
  }

  private isManager(name?: string): name is IManagerDTO {
    return this.managers.includes(name as IManagerDTO);
  }

  private fromRunner(): IManagerDTO | undefined {
    const { npm_config_user_agent: userAgent, npm_execpath: execPath } =
      process.env;

    if (userAgent) {
      const [name] = userAgent.split('/');

      if (this.isManager(name)) return name;
    }

    if (execPath) {
      return this.runnerPatterns.find(({ pattern }) => pattern.test(execPath))
        ?.name;
    }

    return undefined;
  }

  private fromPackage(): IManagerDTO | undefined {
    if (!this.fileManager.checkIfExistsSync(['package.json'])) return undefined;

    const { packageManager } = JSON.parse(
      this.fileManager.readFileSync(['package.json']),
    ) as { packageManager?: string };

    if (!packageManager) return undefined;

    const name = packageManager.replace(this.directivePattern, '');

    if (this.isManager(name)) return name;

    return undefined;
  }

  private fromLockFile(): IManagerDTO | undefined {
    return this.lockFiles.find(({ file }) =>
      this.fileManager.checkIfExistsSync([file]),
    )?.name;
  }

  private parse(dependencies: Array<string>): string {
    if (this.name === 'deno') {
      return dependencies.map(dependency => `npm:${dependency}`).join(' ');
    }

    return dependencies.join(' ');
  }

  public get name(): IManagerDTO {
    return (
      this.fromPackage() ?? this.fromLockFile() ?? this.fromRunner() ?? 'npm'
    );
  }

  public add(dependencies: Array<string>, dev = false): string {
    const packages = this.parse(dependencies);

    if (this.name === 'npm') {
      return `npm install ${packages}${dev ? ' -D' : ''}`;
    }

    if (this.name === 'deno') {
      return `deno add ${packages}${dev ? ' --dev' : ''}`;
    }

    return `${this.name} add ${packages}${dev ? ' -D' : ''}`;
  }

  public remove(dependencies: Array<string>): string {
    const packages = this.parse(dependencies);

    if (this.name === 'npm') return `npm uninstall ${packages}`;

    return `${this.name} remove ${packages}`;
  }
}
