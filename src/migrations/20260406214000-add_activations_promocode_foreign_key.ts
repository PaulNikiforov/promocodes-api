import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActivationsPromocodeForeignKey20260406214000 implements MigrationInterface {
  name = 'AddActivationsPromocodeForeignKey20260406214000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "activations"
      ADD CONSTRAINT "FK_activations_promocode_id"
      FOREIGN KEY ("promocode_id")
      REFERENCES "promocodes"("id")
      ON DELETE RESTRICT
      ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "activations"
      DROP CONSTRAINT "FK_activations_promocode_id"
    `);
  }
}
