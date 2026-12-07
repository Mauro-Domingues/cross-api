export class CreateQueueConfig {
  public execute(): string {
    return `import { baseConfig } from '@utils/baseConfig';

interface IQueueConfigDTO {
  readonly driver: 'kue' | 'bull' | 'bee';
  readonly config: {
    readonly redis: {
      readonly host: string;
      readonly port: number;
      readonly password: string;
      readonly prefix: string;
    };
  };
}

export const queueConfig = baseConfig<IQueueConfigDTO>(
  {
    driver: process.env.QUEUE_DRIVER,
    config: {
      redis: {
        port: Number(process.env.REDIS_PORT),
        host: process.env.REDIS_HOST,
        password: process.env.REDIS_PASSWORD,
        prefix: process.env.REDIS_PREFIX,
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('kue', 'bull', 'bee').required(),
    config: ctx
      .object<IQueueConfigDTO['config']>({
        redis: ctx
          .object<IQueueConfigDTO['config']['redis']>({
            host: ctx.string().hostname().required(),
            port: ctx
              .number()
              .integer()
              .positive()
              .min(1)
              .max(65535)
              .required(),
            password: ctx.string().required(),
            prefix: ctx.string().required(),
          })
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
