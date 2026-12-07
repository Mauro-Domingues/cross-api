export class CreateISendMailDTO {
  public execute(): string {
    return `import type { IParseMailTemplateDTO } from '../../MailTemplateProvider/dtos/IParseMailTemplateDTO';
import type { IMailContactDTO } from './IMailContactDTO';

export interface ISendMailDTO {
  to: IMailContactDTO;
  from?: IMailContactDTO;
  subject: string;
  templateData: IParseMailTemplateDTO;
}
`;
  }
}
