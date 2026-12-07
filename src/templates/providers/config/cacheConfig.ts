export class CreateCacheConfig {
  public execute(): string {
    return `import type { RedisOptions } from 'ioredis';
import { baseConfig } from '@utils/baseConfig';

interface ICacheConfigDTO {
  readonly driver: 'redis';
  readonly config: {
    readonly redis: RedisOptions & { readonly keyPrefix: string };
  };
}

export const cacheConfig = baseConfig<ICacheConfigDTO>(
  {
    driver: 'redis',
    config: {
      redis: {
        port: Number(process.env.REDIS_PORT),
        host: process.env.REDIS_HOST,
        password: process.env.REDIS_PASSWORD,
        keyPrefix: process.env.REDIS_PREFIX,
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('redis').required(),
    config: ctx
      .object<ICacheConfigDTO['config']>({
        redis: ctx
          .object<ICacheConfigDTO['config']['redis']>({
            port: ctx
              .number()
              .integer()
              .positive()
              .min(1)
              .max(65535)
              .required(),
            host: ctx.string().hostname().required(),
            password: ctx.string().allow('').required(),
            keyPrefix: ctx.string().required(),
          })
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
