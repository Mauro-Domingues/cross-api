export class CreateMailConfig {
  public execute(): string {
    return `import { resolve } from 'node:path';
import { baseConfig } from '@utils/baseConfig';

interface IMailConfigDTO {
  readonly driver: 'smtp' | 'ses';
  readonly config: {
    readonly viewsPath: string;
    readonly default: {
      readonly from: {
        readonly name: string;
        readonly email: string;
      };
    };
    readonly smtp: {
      readonly host: string;
      readonly port: number;
      readonly secure: boolean;
      readonly user: string;
      readonly password: string;
    };
    readonly ses: {
      readonly user: string;
      readonly password: string;
      readonly region: string;
    };
  };
}

export const mailConfig = baseConfig<IMailConfigDTO>(
  {
    driver: process.env.MAIL_DRIVER,
    config: {
      viewsPath: resolve(__dirname, '..', 'views'),
      default: {
        from: {
          name: process.env.MAIL_NAME,
          email: process.env.MAIL_ADDRESS,
        },
      },
      smtp: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        user: process.env.SMTP_USER,
        secure: Number(process.env.SMTP_PORT) === 465,
        password: process.env.SMTP_PASSWORD,
      },
      ses: {
        user: process.env.SES_USER,
        password: process.env.SES_PASSWORD,
        region: process.env.SES_REGION,
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('smtp', 'ses').required(),
    config: ctx
      .object<IMailConfigDTO['config']>({
        viewsPath: ctx.string().required(),
        default: ctx
          .object<IMailConfigDTO['config']['default']>({
            from: ctx
              .object<IMailConfigDTO['config']['default']['from']>({
                name: ctx.string().required(),
                email: ctx.string().email().required(),
              })
              .required(),
          })
          .required(),
        smtp: ctx
          .object<IMailConfigDTO['config']['smtp']>({
            host: ctx.string().hostname().allow('').required(),
            port: ctx
              .number()
              .allow(0)
              .integer()
              .positive()
              .min(1)
              .max(65535)
              .required(),
            secure: ctx.boolean().required(),
            user: ctx.string().allow('').required(),
            password: ctx.string().allow('').required(),
          })
          .required(),
        ses: ctx
          .object<IMailConfigDTO['config']['ses']>({
            user: ctx.string().allow('').required(),
            password: ctx.string().allow('').required(),
            region: ctx
              .string()
              .valid(
                'us-east-1',
                'us-east-2',
                'us-west-1',
                'us-west-2',
                'ca-central-1',
                'eu-west-1',
                'eu-west-2',
                'eu-west-3',
                'eu-central-1',
                'eu-central-2',
                'eu-north-1',
                'eu-south-1',
                'ap-south-1',
                'ap-south-2',
                'ap-northeast-1',
                'ap-northeast-2',
                'ap-northeast-3',
                'ap-southeast-1',
                'ap-southeast-2',
                'ap-southeast-3',
                'me-south-1',
                'me-central-1',
                'il-central-1',
                'af-south-1',
                'sa-east-1',
                'us-gov-west-1',
                'us-gov-east-1',
              )
              .allow('')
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
