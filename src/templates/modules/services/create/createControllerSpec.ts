import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';

export class CreateSpecController {
  public constructor(
    private readonly names: Pick<
      IModuleNameDTO,
      'lowerModuleName' | 'upperModuleName' | 'routeModuleName'
    >,
  ) {}

  public execute(): string {
    return `import request from 'supertest';
import { container } from 'tsyringe';
import { app } from '@shared/app';
import type { ICacheProvider } from '@shared/container/providers/CacheProvider/models/ICacheProvider';
import type { IConnection } from '@shared/typeorm';
import { Connection } from '@shared/typeorm';

let connection: IConnection;

describe('Create${this.names.upperModuleName}Controller', (): void => {
  beforeAll(async (): Promise<void> => {
    connection = new Connection();
    await connection.connect();
    await connection.mysql.runMigrations();
  });

  afterAll(async (): Promise<void> => {
    await connection.mysql.dropDatabase();
    await connection.mysql.destroy();
    container.resolve<ICacheProvider>('CacheProvider').close();
    app.server.close();
  });

  it('Should be able to create a new ${this.names.lowerModuleName}', async (): Promise<void> => {
    const response = await request(app.server).post('/${this.names.routeModuleName}').send({
      name: '${this.names.lowerModuleName}',
      description: 'This is a ${this.names.lowerModuleName}',
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toHaveProperty('id');
  });
});
`;
  }
}
