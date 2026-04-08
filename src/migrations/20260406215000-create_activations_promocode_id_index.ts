import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateActivationsPromocodeIdIndex20260406215000 implements MigrationInterface {
  name = 'CreateActivationsPromocodeIdIndex20260406215000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX "idx_activations_promocode_id"
      ON "activations" ("promocode_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "public"."idx_activations_promocode_id"');
  }
}
