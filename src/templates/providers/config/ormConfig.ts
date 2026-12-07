export class CreateOrmConfig {
  public execute(): string {
    return `import type { DataSourceOptions } from 'typeorm';
import { baseConfig } from '@utils/baseConfig';
import { appConfig } from './app';

interface IOrmConfigDTO {
  readonly config: {
    readonly setDatabase: (database: string) => string;
    readonly default: {
      readonly synchronize: boolean;
      readonly entities: Array<string>;
      readonly migrations: Array<string>;
    };
    readonly mysql: DataSourceOptions & { readonly type: 'mysql' };
  };
}

export const ormConfig = baseConfig<IOrmConfigDTO>(
  {
    config: {
      setDatabase: (database: string): string =>
        appConfig.config.apiMode === 'test' ? 'database_test' : database,
      default: {
        synchronize: appConfig.config.apiMode === 'development',
        entities: [\`\${__dirname}/../modules/**/entities/*.{js,ts}\`],
        migrations: [\`\${__dirname}/../shared/typeorm/migrations/*.{js,ts}\`],
      },
      mysql: {
        type: 'mysql',
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT),
        username: process.env.MYSQL_USER,
        password: process.env.MYSQL_PASSWORD,
        database: process.env.MYSQL_DATABASE,
      },
    },
  },
  ctx => {
    const dataSourceSchema = ctx.object<DataSourceOptions>({
      host: ctx.string().hostname().required(),
      port: ctx.number().integer().positive().min(1).max(65535).required(),
      username: ctx.string().required(),
      password: ctx.string().required(),
      database: ctx.string().required(),
    });

    return {
      config: ctx
        .object<IOrmConfigDTO['config']>({
          setDatabase: ctx.function().arity(1).required(),
          default: ctx
            .object<IOrmConfigDTO['config']['default']>({
              synchronize: ctx.boolean().required(),
              entities: ctx
                .array()
                .items(ctx.string().min(1))
                .min(1)
                .required(),
              migrations: ctx
                .array()
                .items(ctx.string().min(1))
                .min(1)
                .required(),
            })
            .required(),
          mysql: dataSourceSchema
            .keys({
              type: ctx.string().valid('mysql').required(),
            })
            .required(),
        })
        .required(),
    };
  },
);
`;
  }
}
