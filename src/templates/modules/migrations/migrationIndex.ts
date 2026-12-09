export class CreateMigrationIndex {
  public execute(): string {
    return `import type { DataSource } from 'typeorm';
import { Connection } from '../index';

async function mysqlMigrations(mysql: DataSource): Promise<void> {
  await mysql.runMigrations();
  return mysql.destroy();
}

(async function main(): Promise<void> {
  const connection = new Connection(process.argv[2]);
  await connection.connect();

  return mysqlMigrations(connection.mysql);
})().catch((error: Error) => {
  console.error(error);
  process.exitCode = 1;
});
`;
  }
}
