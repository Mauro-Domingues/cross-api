export class CreateAuthConfig {
  public execute(): string {
    return `import { passportJwtSecret } from 'jwks-rsa';
import type { StrategyOptionsWithoutRequest as JwtStrategyOptions } from 'passport-jwt';
import { ExtractJwt } from 'passport-jwt';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { baseConfig } from '@utils/baseConfig';
import { appConfig } from './app';

interface IAuthConfigDTO {
  readonly config: {
    readonly jwt: JwtStrategyOptions;
  };
}

export const authConfig = baseConfig<IAuthConfigDTO>(
  {
    config: {
      jwt: {
        ...(() => {
          if (appConfig.config.apiMode === 'test') {
            return {
              secretOrKey: readFileSync(
                resolve(__dirname, '..', 'keys', 'public.pem'),
              ),
            };
          }
          return {
            secretOrKeyProvider: passportJwtSecret({
              jwksUri: \`\${appConfig.config.apiUrl}/jwks\`,
              cache: true,
              rateLimit: true,
            }),
          };
        })(),
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        algorithms: ['RS256'],
      },
    },
  },
  ctx => ({
    config: ctx
      .object<IAuthConfigDTO['config']>({
        jwt: ctx
          .object<IAuthConfigDTO['config']['jwt']>({
            jwtFromRequest: ctx.function().arity(1).required(),
            algorithms: ctx
              .array()
              .items(
                ctx
                  .string()
                  .valid(
                    'HS256',
                    'HS384',
                    'HS512',
                    'RS256',
                    'RS384',
                    'RS512',
                    'ES256',
                    'ES384',
                    'ES512',
                    'PS256',
                    'PS384',
                    'PS512',
                    'none',
                  ),
              )
              .min(1)
              .required(),
            secretOrKey: ctx.binary().when(ctx.ref('$apiMode'), {
              is: 'test',
              then: ctx.required(),
              otherwise: ctx.forbidden(),
            }),
            secretOrKeyProvider: ctx
              .function()
              .arity(3)
              .when(ctx.ref('$apiMode'), {
                not: 'test',
                then: ctx.required(),
                otherwise: ctx.forbidden(),
              }),
          })
          .required(),
      })
      .required(),
  }),
  { context: { apiMode: appConfig.config.apiMode } },
);
`;
  }
}
