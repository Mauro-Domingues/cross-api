export class CreateIMessaging {
  public execute(): string {
    return `import type { IModel } from 'cross-proxy';

export interface IMessagingProvider extends IModel {}
`;
  }
}
