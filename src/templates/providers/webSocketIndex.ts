export class CreateWebSocketIndex {
  public execute(): string {
    return `import { container } from 'tsyringe';
import { webSocketConfig } from '@config/webSocket';
import { WSProvider } from './implementations/WSProvider';
import type { IWebSocketProvider } from './models/IWebSocketProvider';

const providers: Record<
  typeof webSocketConfig.driver,
  () => IWebSocketProvider
> = {
  ws: () => container.resolve(WSProvider),
};

container.registerInstance<IWebSocketProvider>(
  'WebSocketProvider',
  providers[webSocketConfig.driver](),
);
`;
  }
}
