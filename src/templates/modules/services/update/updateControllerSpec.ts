import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import { BaseTemplateModule } from '#templates/modules/base';

export class UpdateSpecController extends BaseTemplateModule {
  public constructor(
    private readonly names: Omit<
      IModuleNameDTO,
      'pluralUpperModuleName' | 'dbModuleName'
    >,
    fatherNames:
      | Pick<IModuleNameDTO, 'pluralLowerModuleName' | 'lowerModuleName'>
      | undefined,
  ) {
    super(names, fatherNames);
  }

  public execute(): string {
    return `import request from 'supertest';
import { container } from 'tsyringe';
import { v4 as uuid } from 'uuid';
import { ${this.names.upperModuleName} } from '@modules/${this.baseNames.pluralLowerModuleName}/entities/${this.names.upperModuleName}';
import { app } from '@shared/app';
import type { ICacheProvider } from '@shared/container/providers/CacheProvider/models/ICacheProvider';
import type { IConnection } from '@shared/typeorm';
import { Connection } from '@shared/typeorm';

const id = uuid();
let connection: IConnection;

describe('Update${this.names.upperModuleName}Controller', (): void => {
  beforeAll(async (): Promise<void> => {
    connection = new Connection();
    await connection.connect();
    await connection.mysql.runMigrations();

    await connection.mysql
      .createQueryBuilder()
      .insert()
      .into(${this.names.upperModuleName})
      .values({
        id,
        name: '${this.names.lowerModuleName}',
        description: 'This is a ${this.names.lowerModuleName}',
      })
      .execute();
  });

  afterAll(async (): Promise<void> => {
    await connection.mysql.dropDatabase();
    await connection.mysql.destroy();
    container.resolve<ICacheProvider>('CacheProvider').close();
    app.server.close();
  });

  it('Should be able to update a ${this.names.lowerModuleName}', async (): Promise<void> => {
    const response = await request(app.server).put(\`/${this.names.routeModuleName}/\${id}\`).send({
      name: 'updated${this.names.upperModuleName}',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toEqual('updated${this.names.upperModuleName}');
  });
});
`;
  }
}
