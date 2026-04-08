import fs from 'fs';
import path from 'path';
import { MigrationInterface, QueryRunner } from 'typeorm';

type MockPromocodeRow = {
  code: string;
  discount: number;
  maxActivations: number;
  expiresAt: string;
  isActive: boolean;
};

function getMockPromocodesCsvPath(): string {
  return path.resolve(process.cwd(), 'seed-data', 'mock_promocodes.csv');
}

function parseMockPromocodesCsv(fileContent: string): MockPromocodeRow[] {
  return fileContent
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const [code, discount, maxActivations, expiresAt, isActive] = line.split(',');

      if (!code || !discount || !maxActivations || !expiresAt || !isActive) {
        throw new Error(`Invalid mock promocode CSV row: ${line}`);
      }

      return {
        code,
        discount: Number(discount),
        maxActivations: Number(maxActivations),
        expiresAt,
        isActive: isActive === 'true',
      };
    });
}

function loadMockPromocodes(): MockPromocodeRow[] {
  const csvPath = getMockPromocodesCsvPath();

  if (!fs.existsSync(csvPath)) {
    throw new Error(`Mock promocode CSV file was not found at ${csvPath}`);
  }

  return parseMockPromocodesCsv(fs.readFileSync(csvPath, 'utf8'));
}

export class SeedMockPromocodesFromCsv20260406216000 implements MigrationInterface {
  name = 'SeedMockPromocodesFromCsv20260406216000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      return;
    }

    const rows = loadMockPromocodes();

    for (const row of rows) {
      await queryRunner.query(
        `
          INSERT INTO "promocodes" ("code", "discount", "max_activations", "expires_at", "is_active")
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT ("code") DO NOTHING
        `,
        [row.code, row.discount, row.maxActivations, row.expiresAt, row.isActive],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      return;
    }

    const rows = loadMockPromocodes();
    const codes = rows.map((row) => row.code);

    if (codes.length === 0) {
      return;
    }

    await queryRunner.query(
      `
        DELETE FROM "activations"
        WHERE "promocode_id" IN (
          SELECT "id" FROM "promocodes" WHERE "code" = ANY($1)
        )
      `,
      [codes],
    );

    await queryRunner.query(
      `
        DELETE FROM "promocodes"
        WHERE "code" = ANY($1)
      `,
      [codes],
    );
  }
}
