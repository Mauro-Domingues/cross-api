export class CreateMailTemplateConfig {
  public execute(): string {
    return `import { baseConfig } from '@utils/baseConfig';

interface IMailTemplateConfigDTO {
  readonly driver: 'handlebars';
}

export const mailTemplateConfig = baseConfig<IMailTemplateConfigDTO>(
  {
    driver: 'handlebars',
  },
  ctx => ({
    driver: ctx.string().valid('handlebars').required(),
  }),
);
`;
  }
}
