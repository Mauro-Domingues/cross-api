export class CreateEncryptionConfig {
  public execute(): string {
    return String.raw`import { getCiphers } from 'node:crypto';
import { resolve } from 'node:path';
import type { IIntervalDTO } from '@dtos/IIntervalDTO';
import { baseConfig } from '@utils/baseConfig';

interface IEncryptionConfigDTO {
  readonly driver: 'encryption';
  readonly config: {
    readonly assetsPath: string;
    readonly keysPath: string;
    readonly jwksPath: string;
    readonly crypto: {
      readonly bytes: number;
      readonly algorithm: string;
      readonly encoding: BufferEncoding;
      readonly secretKey: string;
      readonly jwtLifetime: IIntervalDTO;
      readonly refreshLifetime: IIntervalDTO;
    };
  };
}

export const encryptionConfig = baseConfig<IEncryptionConfigDTO>(
  {
    driver: 'encryption',
    config: {
      keysPath: resolve(__dirname, '..', 'keys'),
      assetsPath: resolve(__dirname, '..', 'assets'),
      jwksPath: resolve(__dirname, '..', 'assets', '.well-known', 'jwks.json'),
      crypto: {
        bytes: 16,
        algorithm: 'aes-256-ctr',
        encoding: 'hex',
        secretKey: process.env.CRYPTO_SECRET_KEY,
        jwtLifetime: process.env.JWT_LIFETIME ?? '1d',
        refreshLifetime: process.env.REFRESH_LIFETIME ?? '30d',
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('encryption').required(),
    config: ctx
      .object<IEncryptionConfigDTO['config']>({
        assetsPath: ctx.string().required(),
        keysPath: ctx.string().required(),
        jwksPath: ctx.string().required(),
        crypto: ctx
          .object<IEncryptionConfigDTO['config']['crypto']>({
            bytes: ctx.number().integer().min(1).required(),
            algorithm: ctx
              .string()
              .valid(...getCiphers())
              .required(),
            encoding: ctx
              .string()
              .valid(
                'ascii',
                'utf8',
                'utf-8',
                'utf16le',
                'utf-16le',
                'ucs2',
                'ucs-2',
                'base64',
                'base64url',
                'latin1',
                'binary',
                'hex',
              )
              .required(),
            secretKey: ctx
              .string()
              .length(
                ctx.ref('bytes', {
                  adjust: value => value * 2,
                }),
              )
              .required()
              .allow('')
              .required(),
            jwtLifetime: ctx
              .string()
              .pattern(/^\d+(d|h|min|s|ms)$/)
              .required(),
            refreshLifetime: ctx
              .string()
              .pattern(/^\d+(d|h|min|s|ms)$/)
              .required(),
          })
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
