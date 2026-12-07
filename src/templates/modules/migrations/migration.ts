import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';

export class CreateMigration {
  public constructor(
    private readonly names: Pick<
      IModuleNameDTO,
      'upperModuleName' | 'dbModuleName'
    >,
    private readonly timestamp: number,
  ) {}

  public execute(): string {
    return `import type { MigrationInterface, QueryRunner } from 'typeorm';
import { Table } from 'typeorm';
import { BaseMigration } from '@shared/container/modules/migrations/BaseMigration';

export class ${this.names.upperModuleName}${this.timestamp}
  extends BaseMigration
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: '${this.names.dbModuleName}',
        columns: [
          ...this.baseColumns,
          {
            name: 'name',
            type: 'varchar',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'varchar',
            isNullable: true,
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('${this.names.dbModuleName}', true);
  }
}
`;
  }
}
