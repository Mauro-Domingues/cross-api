export class CreateAppConfig {
  public execute(): string {
    return String.raw`import { cpus } from 'node:os';
import { baseConfig } from '@utils/baseConfig';

interface IAppConfigDTO {
  readonly config: {
    readonly apiMode: 'development' | 'production' | 'test';
    readonly apiUrl: string;
    readonly apiPort: number;
    readonly apiWorkers: number;
    readonly allowedDomains: Array<string>;
  };
}

export const appConfig = baseConfig<IAppConfigDTO>(
  {
    config: {
      apiMode: process.env.NODE_ENV,
      apiUrl: process.env.API_URL,
      apiPort: process.env.API_PORT,
      apiWorkers: process.env.API_WORKERS,
      allowedDomains: process.env.ALLOWED_DOMAINS?.split(/[\s,]+/),
    },
  },
  ctx => ({
    config: ctx
      .object<IAppConfigDTO['config']>({
        apiMode: ctx
          .string()
          .valid('development', 'production', 'test')
          .required(),
        apiUrl: ctx
          .string()
          .uri({ scheme: ['http', 'https'] })
          .required(),
        apiPort: ctx.number().integer().positive().min(1).max(65535).required(),
        apiWorkers: ctx
          .number()
          .integer()
          .positive()
          .min(1)
          .max(cpus().length)
          .required(),
        allowedDomains: ctx
          .array()
          .items(ctx.string().uri({ scheme: ['http', 'https'] }))
          .min(1)
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
