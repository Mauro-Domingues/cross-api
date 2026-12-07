export class CreateWebSocketConfig {
  public execute(): string {
    return `import { baseConfig } from '@utils/baseConfig';

interface IWebSocketConfigDTO {
  readonly driver: 'ws';
}

export const webSocketConfig = baseConfig<IWebSocketConfigDTO>(
  {
    driver: 'ws',
  },
  ctx => ({
    driver: ctx.string().valid('ws').required(),
  }),
);
`;
  }
}
