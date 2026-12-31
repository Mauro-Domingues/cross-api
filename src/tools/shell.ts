import { execSync } from 'node:child_process';
import type { IHelpDTO } from '#interfaces/IMessageDTO/IHelpDTO';
import type { IShellDTO } from '#interfaces/ISingletonDTO/IShellDTO';
import { CustomError } from '#tools/customError';
import { Messages } from '#tools/messages';

export class Shell {
  private readonly packageVersionPattern: RegExp;
  private readonly addRemovePattern: RegExp;
  private readonly allowedPattern: RegExp;
  private readonly helpMessages: IHelpDTO;
  private readonly managerPattern: RegExp;
  private static instance: IShellDTO;

  private constructor() {
    this.packageVersionPattern =
      /(npm:)?(@[\w-]+\/[\w-]+|[\w-]+)(@\^?[\d.]+)? ?/;
    this.addRemovePattern =
      /((yarn|pnpm|bun|deno) (add|remove)|npm (install|uninstall))( -D| --dev)?/;
    this.helpMessages = Messages.getInstance().help;
    this.managerPattern = new RegExp(
      `${this.addRemovePattern.source} (${this.packageVersionPattern.source})+`,
    );
    this.allowedPattern = new RegExp(`^${this.managerPattern.source}$`);
  }

  public static getInstance(): IShellDTO {
    if (!Shell.instance) {
      Shell.instance = new Shell();
    }
    return Shell.instance;
  }

  public execute(command: string): string {
    if (this.allowedPattern.test(command)) {
      return execSync(command, { encoding: 'utf-8', stdio: 'inherit' });
    }
    throw new CustomError({
      message: ['"', command, '"', this.helpMessages.errors.invalidOption],
      color: 'red',
      options: ['bold', 'breakStart', 'breakEnd'],
    });
  }
}
