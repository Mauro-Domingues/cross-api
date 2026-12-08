import { FileManager } from '#tools/fileManager';

export class Manager {
  private readonly fileManager: FileManager;
  private readonly directivePattern: RegExp;
  private readonly lockFiles: Array<{
    name: 'yarn' | 'pnpm' | 'npm';
    file: string;
  }>;

  public constructor() {
    this.fileManager = FileManager.getInstance();
    this.directivePattern = /@.*/;
    this.lockFiles = [
      { name: 'yarn', file: 'yarn.lock' },
      { name: 'pnpm', file: 'pnpm-lock.yaml' },
      { name: 'npm', file: 'package-lock.json' },
    ];
  }

  private fromPackage(): 'yarn' | 'pnpm' | 'npm' | undefined {
    if (!this.fileManager.checkIfExistsSync(['package.json'])) return undefined;

    const { packageManager } = JSON.parse(
      this.fileManager.readFileSync(['package.json']),
    ) as { packageManager?: string };

    if (!packageManager) return undefined;

    const name = packageManager.replace(this.directivePattern, '');

    if (name === 'yarn' || name === 'pnpm' || name === 'npm') return name;

    return undefined;
  }

  private fromLockFile(): 'yarn' | 'pnpm' | 'npm' | undefined {
    return this.lockFiles.find(({ file }) =>
      this.fileManager.checkIfExistsSync([file]),
    )?.name;
  }

  public get name(): 'yarn' | 'pnpm' | 'npm' {
    return this.fromPackage() ?? this.fromLockFile() ?? 'yarn';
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
