export class CreateIQueueDTO {
  public execute(): string {
    return `import type { IHandleDTO } from './IHandleDTO';

export type IQueueDTO<T> = Record<
  Capitalize<string>,
  InstanceType<IHandleDTO<unknown>> & {
    queue: T;
  }
>;
`;
  }
}
