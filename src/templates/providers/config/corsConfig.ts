export class CreateCorsConfig {
  public execute(): string {
    return `import type { CorsOptions as ICorsConfigDTO } from 'cors';
import { AppError } from '@shared/errors/AppError';
import { baseConfig } from '@utils/baseConfig';
import { appConfig } from './app';

export const corsConfig = baseConfig<ICorsConfigDTO>(
  {
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    origin(origin, callback) {
      if (appConfig.config.apiMode === 'production') {
        if (origin && appConfig.config.allowedDomains?.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new AppError('FORBIDDEN', \`"\${origin}" not allowed by CORS\`, 403),
        );
      }
      return callback(null, true);
    },
  },
  ctx => ({
    methods: ctx
      .array()
      .items(
        ctx.string().valid('GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'),
      )
      .min(1)
      .required(),
    origin: ctx.function().arity(2).required(),
  }),
);
`;
  }
}
