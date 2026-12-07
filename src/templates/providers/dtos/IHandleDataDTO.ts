export class CreateIHandleDataDTO {
  public execute(): string {
    return `import type { IHandleDTO } from './IHandleDTO.js';

export type IHandleDataDTO<T extends IHandleDTO> =
  InstanceType<T> extends {
    handle(args: { data: infer Data extends object }): unknown;
  }
    ? Data
    : never;
`;
  }
}
