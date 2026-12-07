export class CreateMessagingConfig {
  public execute(): string {
    return `import type { IKafkaConfigDTO } from 'cross-kafka';
import { logLevel } from 'cross-kafka';
import { baseConfig } from '@utils/baseConfig';

interface IMessagingConfigDTO {
  readonly driver: 'kafka';
  readonly config: {
    readonly kafka: IKafkaConfigDTO;
  };
}

export const messagingConfig = baseConfig<IMessagingConfigDTO>(
  {
    driver: 'kafka',
    config: {
      kafka: {
        observerTimeout: 40000,
        client: {
          brokers: [process.env.KAFKA_BROKERS],
          requestTimeout: 30000,
          logLevel: logLevel.NOTHING,
          clientId: process.env.KAFKA_CLIENT_ID,
        },
        consumer: {
          groupId: process.env.KAFKA_GROUP_ID,
          allowAutoTopicCreation: true,
        },
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('kafka').required(),
    config: ctx
      .object<IMessagingConfigDTO['config']>({
        kafka: ctx
          .object<IMessagingConfigDTO['config']['kafka']>({
            observerTimeout: ctx.number().integer().positive().required(),
            client: ctx.object<
              IMessagingConfigDTO['config']['kafka']['client']
            >({
              clientId: ctx.string().required(),
              brokers: ctx.array().items(ctx.string()).min(1).required(),
              requestTimeout: ctx.number().integer().positive().required(),
              logLevel: ctx
                .number()
                .valid(...Object.values(logLevel))
                .required(),
            }),
            consumer: ctx.object<
              IMessagingConfigDTO['config']['kafka']['consumer']
            >({
              groupId: ctx.string().required(),
              allowAutoTopicCreation: ctx.boolean().required(),
            }),
          })
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
