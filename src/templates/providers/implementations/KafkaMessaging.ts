export class CreateKafkaMessaging {
  public execute(): string {
    return `import { KafkaCore } from 'cross-kafka';
import { messagingConfig } from '@config/messaging';
import type { IMessagingProvider } from '../models/IMessagingProvider';

export class KafkaProvider extends KafkaCore implements IMessagingProvider {
  public constructor() {
    super(messagingConfig.config.kafka);
  }
}
`;
  }
}
