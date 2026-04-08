import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePromocodesTable20260406212000 implements MigrationInterface {
  name = 'CreatePromocodesTable20260406212000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "promocodes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" character varying(64) NOT NULL,
        "discount" integer NOT NULL,
        "max_activations" integer NOT NULL,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_promocodes_code" UNIQUE ("code"),
        CONSTRAINT "chk_promocodes_discount_range" CHECK ("discount" BETWEEN 1 AND 99),
        CONSTRAINT "chk_promocodes_max_activations_positive" CHECK ("max_activations" > 0),
        CONSTRAINT "PK_promocodes_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "promocodes"');
  }
}
