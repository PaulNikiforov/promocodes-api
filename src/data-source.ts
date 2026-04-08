import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';

dotenv.config();

const DB_USERNAME = process.env.DB_USERNAME;
const DB_PASSWORD = process.env.DB_PASSWORD;
if (!DB_USERNAME || !DB_PASSWORD) {
  throw new Error('DB_USERNAME and DB_PASSWORD environment variables must be set');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: DB_USERNAME,
  password: DB_PASSWORD,
  database: process.env.DB_NAME || 'promocodes',
  synchronize: false,
  logging: false,
  entities: [__dirname + '/entities/*{.ts,.js}'],
  subscribers: [],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
});
