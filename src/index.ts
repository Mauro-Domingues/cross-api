#!/usr/bin/env node

import { argv, stderr } from 'node:process';
import type { IActionDTO } from '#interfaces/IActionDTO';
import type { IHelpDTO } from '#interfaces/IMessageDTO/IHelpDTO';
import { Board } from '#tools/board';
import { ConfigJson } from '#tools/config';
import { CustomError } from '#tools/customError';
import { ConfigLanguage } from '#tools/languageConfig';
import { DeleteRegister } from '#tools/lastModification/delete/index';
import { ListProvider } from '#tools/listProvider';
import { CreateApi } from '#tools/makeApi/index';
import { CreateModule } from '#tools/makeModule/index';
import { CreateProvider } from '#tools/makeProvider/index';
import { Manager } from '#tools/manager';
import { Manifest } from '#tools/manifest';
import { Messages } from '#tools/messages';
import { GetNames } from '#tools/names';

new (class Main {
  private readonly fullCommand: [keyof IActionDTO, ...Array<string>];
  private readonly getFatherNames: GetNames;
  private readonly command: keyof IActionDTO;
  private readonly manager: Manager;
  private readonly helpMessages: IHelpDTO;
  private readonly actions: IActionDTO;
  private readonly getNames: GetNames;
  private readonly father: string;
  private readonly arg: string;

  public constructor() {
    const [, , ...fullCommand] = argv;
    const [command, arg, father] = fullCommand;
    this.fullCommand = fullCommand;
    this.command = command;
    this.father = father;
    this.arg = arg;
    this.getFatherNames = new GetNames(this.father);
    this.getNames = new GetNames(this.arg);
    this.manager = new Manager();
    this.helpMessages = Messages.getInstance().help;
    this.actions = Object.freeze<IActionDTO>({
      'make:provider': () =>
        new CreateProvider(this.arg, this.getFatherNames.execute()),
      'list:provider': () => new ListProvider(),
      'make:module': () =>
        new CreateModule(
          this.getNames.execute(),
          this.getFatherNames.execute(),
        ),
      language: () => new ConfigLanguage(),
      'make:api': () => new CreateApi(),
      config: () => new ConfigJson(),
      help: () => new Board(),
      revert: () => new DeleteRegister(),
    });
  }

  private validateCommand(): void {
    if (!Object.hasOwn(this.actions, this.command)) {
      throw new CustomError([
        {
          message: this.helpMessages.errors.notFound,
          color: 'red',
          options: ['bold', 'breakStart', 'breakEnd'],
        },
        {
          message: this.helpMessages.description.attempt.action,
          color: 'blue',
          options: ['bold'],
        },
        {
          message: [this.manager.exec('help'), ' '],
          color: 'yellow',
          options: ['bold'],
        },
        {
          message: this.helpMessages.description.attempt.info,
          color: 'blue',
          options: ['bold', 'breakEnd'],
        },
      ]);
    }
  }

  public execute(): void {
    try {
      this.validateCommand();
      this.actions[this.command]().execute();
    } catch (error) {
      if (!(error instanceof CustomError)) throw error;

      stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    } finally {
      Manifest.getInstance().flush(this.fullCommand);
    }
  }
})().execute();
