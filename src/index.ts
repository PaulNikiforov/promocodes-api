import express from 'express';
import fs from 'fs';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { validateSecurityConfig } from './middlewares/AuthenticationMiddleware';
import { corsPolicy } from './middlewares/CorsMiddleware';
import { applySecurityHeaders } from './middlewares/SecurityHeadersMiddleware';
import { NotFoundError } from './errors/NotFoundError';
import { AppDataSource } from './data-source';
import promocodeRoutes from './routes/PromocodeRoutes';
import { errorHandler } from './middlewares/ErrorHandlerMiddleware';
import { buildSwaggerDevAuthScript, getSwaggerDevAuthConfig } from './utils/SwaggerDevAuth';
import { validateRateLimitConfig } from './middlewares/RateLimitMiddleware';
import YAML = require('yamljs');

const DEFAULT_PORT = 3000;

const app = express();
const port = parseInt(process.env.APP_PORT || String(DEFAULT_PORT));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`APP_PORT must be a valid port number (1-65535), got: "${process.env.APP_PORT}"`);
}
const openapiPath = path.resolve(process.cwd(), 'openapi.yaml');

validateSecurityConfig();
validateRateLimitConfig();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(applySecurityHeaders);
app.use(corsPolicy);
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '16kb' }));

if (fs.existsSync(openapiPath)) {
  const openapiDocument = YAML.load(openapiPath);
  const swaggerDevAuthScript = buildSwaggerDevAuthScript();
  const swaggerDevAuthConfig = getSwaggerDevAuthConfig();

  if (swaggerDevAuthScript) {
    app.get('/swagger-dev-auth.js', (req, res) => {
      res.type('application/javascript').send(swaggerDevAuthScript);
    });
  }

  app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(openapiDocument, {
      customJs: swaggerDevAuthScript ? '/swagger-dev-auth.js' : undefined,
      swaggerOptions: {
        persistAuthorization: true,
      },
    }),
  );

  if (swaggerDevAuthConfig) {
    console.log('Swagger dev authorization is enabled with separate dev-only API keys');
  }
} else {
  console.warn(`OpenAPI spec not found at ${openapiPath}, Swagger UI disabled`);
}

app.use('/api/promocodes', promocodeRoutes);

app.use((req, res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
});

app.use(errorHandler);

AppDataSource.initialize()
  .then(() => {
    console.log('Database connection established successfully');

    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch((error: Error) => {
    console.error('Error during database initialization:', error);
    process.exit(1);
  });
