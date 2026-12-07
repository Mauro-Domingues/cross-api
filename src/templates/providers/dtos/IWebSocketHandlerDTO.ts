export class CreateIWebSocketHandlerDTO {
  public execute(): string {
    return `import type { IWebSocketMessageDTO } from './IWebSocketMessageDTO';

export type IWebSocketHandlerDTO<T = unknown> = (
  data: IWebSocketMessageDTO<T>,
) => void | Promise<void>;
`;
  }
}
