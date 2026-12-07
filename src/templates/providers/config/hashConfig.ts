export class CreateHashConfig {
  public execute(): string {
    return `import { baseConfig } from '@utils/baseConfig';

interface IHashConfigDTO {
  readonly driver: 'bcrypt';
  readonly config: { readonly salt: number | string };
}

export const hashConfig = baseConfig<IHashConfigDTO>(
  {
    driver: 'bcrypt',
    config: { salt: Number(process.env.HASH_SECRET_KEY) },
  },
  ctx => ({
    driver: ctx.string().valid('bcrypt').required(),
    config: ctx
      .object<IHashConfigDTO['config']>({
        salt: ctx
          .alternatives()
          .try(ctx.number().integer().positive().min(1), ctx.string().min(1))
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
