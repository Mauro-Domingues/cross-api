export class CreateIWebSocket {
  public execute(): string {
    return `import type { Server } from 'node:http';
import type { IWebSocketHandlerDTO } from '../dtos/IWebSocketHandlerDTO';
import type { IWebSocketMessageDTO } from '../dtos/IWebSocketMessageDTO';

export interface IWebSocketProvider {
  sendMessage<T>(data: IWebSocketMessageDTO<T>): void;
  listen(type: string, ...data: Array<IWebSocketHandlerDTO>): void;
  setupWebSocket(server: Server): void;
  close(): void;
}
`;
  }
}
