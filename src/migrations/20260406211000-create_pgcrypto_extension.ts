import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePgcryptoExtension20260406211000 implements MigrationInterface {
  name = 'CreatePgcryptoExtension20260406211000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP EXTENSION IF EXISTS "pgcrypto"');
  }
}
