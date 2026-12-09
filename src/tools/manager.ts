import { FileManager } from '#tools/fileManager';

export class Manager {
  private readonly fileManager: FileManager;
  private readonly directivePattern: RegExp;
  private readonly lockFiles: Array<{
    name: 'yarn' | 'pnpm' | 'npm';
    file: string;
  }>;
  private readonly runnerPatterns: Array<{
    name: 'yarn' | 'pnpm' | 'npm';
    pattern: RegExp;
  }>;

  public constructor() {
    this.fileManager = FileManager.getInstance();
    this.directivePattern = /@.*/;
    this.lockFiles = [
      { name: 'yarn', file: 'yarn.lock' },
      { name: 'pnpm', file: 'pnpm-lock.yaml' },
      { name: 'npm', file: 'package-lock.json' },
    ];
    this.runnerPatterns = [
      { name: 'yarn', pattern: /yarn/ },
      { name: 'pnpm', pattern: /pnpm/ },
      { name: 'npm', pattern: /npm|npx/ },
    ];
  }

  private isManager(name?: string): name is 'yarn' | 'pnpm' | 'npm' {
    return name === 'yarn' || name === 'pnpm' || name === 'npm';
  }

  private fromRunner(): 'yarn' | 'pnpm' | 'npm' | undefined {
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

  private fromPackage(): 'yarn' | 'pnpm' | 'npm' | undefined {
    if (!this.fileManager.checkIfExistsSync(['package.json'])) return undefined;

    const { packageManager } = JSON.parse(
      this.fileManager.readFileSync(['package.json']),
    ) as { packageManager?: string };

    if (!packageManager) return undefined;

    const name = packageManager.replace(this.directivePattern, '');

    if (this.isManager(name)) return name;

    return undefined;
  }

  private fromLockFile(): 'yarn' | 'pnpm' | 'npm' | undefined {
    return this.lockFiles.find(({ file }) =>
      this.fileManager.checkIfExistsSync([file]),
    )?.name;
  }

  public get name(): 'yarn' | 'pnpm' | 'npm' {
    return (
      this.fromPackage() ?? this.fromLockFile() ?? this.fromRunner() ?? 'npm'
    );
  }

  public add(dependencies: Array<string>, dev = false): string {
    const packages = dependencies.join(' ');
    const flag = dev ? ' -D' : '';

    if (this.name === 'npm') return `npm install ${packages}${flag}`;

    return `${this.name} add ${packages}${flag}`;
  }

  public remove(dependencies: Array<string>): string {
    const packages = dependencies.join(' ');

    if (this.name === 'npm') return `npm uninstall ${packages}`;

    return `${this.name} remove ${packages}`;
  }
}
