export class CreateIMail {
  public execute(): string {
    return `import type { ISendMailDTO } from '../dtos/ISendMailDTO';

export interface IMailProvider {
  sendMail(data: ISendMailDTO): Promise<void>;
}
`;
  }
}
