export class CreateLeadConfig {
  public execute(): string {
    return `import { baseConfig } from '@utils/baseConfig';

interface ILeadConfigDTO {
  readonly driver: 'rdstation';
  readonly config: {
    readonly rdstation: {
      readonly apiUrl: string;
      readonly clientId: string;
      readonly clientSecret: string;
      readonly code: string;
      readonly publicApiKey: string;
    };
  };
}

export const leadConfig = baseConfig<ILeadConfigDTO>(
  {
    driver: 'rdstation',
    config: {
      rdstation: {
        apiUrl: process.env.RDSTATION_API_URL,
        clientId: process.env.RDSTATION_CLIENT_ID,
        clientSecret: process.env.RDSTATION_CLIENT_SECRET,
        code: process.env.RDSTATION_CODE,
        publicApiKey: process.env.RDSTATION_PUBLIC_API_KEY,
      },
    },
  },
  ctx => ({
    driver: ctx.string().valid('rdstation').required(),
    config: ctx
      .object<ILeadConfigDTO['config']>({
        rdstation: ctx
          .object<ILeadConfigDTO['config']['rdstation']>({
            apiUrl: ctx.string().uri().required(),
            clientId: ctx.string().allow('').required(),
            clientSecret: ctx.string().allow('').required(),
            code: ctx.string().allow('').required(),
            publicApiKey: ctx.string().allow('').required(),
          })
          .required(),
      })
      .required(),
  }),
);
`;
  }
}
