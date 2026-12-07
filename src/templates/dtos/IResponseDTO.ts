export class CreateIResponseDTO {
  public execute(): string {
    return `import type { ICodeDTO } from './ICodeDTO';

export interface IResponseDTO<T> {
  code: number;
  messageCode: ICodeDTO;
  message: string;
  data: T;
}
`;
  }
}
