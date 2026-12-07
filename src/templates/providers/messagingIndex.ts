export class CreateMessagingIndex {
  public execute(): string {
    return `import { container } from 'tsyringe';
import { messagingConfig } from '@config/messaging';
import { KafkaProvider } from './implementations/KafkaProvider';
import type { IMessagingProvider } from './models/IMessagingProvider';

const providers: Record<
  typeof messagingConfig.driver,
  () => IMessagingProvider
> = {
  kafka: () => container.resolve(KafkaProvider),
};

container.registerInstance<IMessagingProvider>(
  'MessagingProvider',
  providers[messagingConfig.driver](),
);
`;
  }
}
