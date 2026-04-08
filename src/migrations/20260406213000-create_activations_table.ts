import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateActivationsTable20260406213000 implements MigrationInterface {
  name = 'CreateActivationsTable20260406213000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "activations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "promocode_id" uuid NOT NULL,
        "email" character varying(255) NOT NULL,
        "activated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "uq_activations_promocode_email" UNIQUE ("promocode_id", "email"),
        CONSTRAINT "PK_activations_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "activations"');
  }
}
