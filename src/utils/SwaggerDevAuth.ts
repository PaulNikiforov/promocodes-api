import crypto from 'crypto';

interface SwaggerDevAuthConfig {
  adminApiKey: string;
  clientApiKey: string;
}

const isDevEnvironment = process.env.NODE_ENV !== 'production';

function resolveDevKey(envName: string, prefix: string): string {
  const configuredValue = process.env[envName]?.trim();
  if (configuredValue) {
    return configuredValue;
  }

  return `${prefix}-${crypto.randomBytes(16).toString('hex')}`;
}

const swaggerDevAuthConfig: SwaggerDevAuthConfig | null = isDevEnvironment
  ? {
      clientApiKey: resolveDevKey('SWAGGER_DEV_CLIENT_API_KEY', 'swagger-dev-client'),
      adminApiKey: resolveDevKey('SWAGGER_DEV_ADMIN_API_KEY', 'swagger-dev-admin'),
    }
  : null;

export function getSwaggerDevAuthConfig(): SwaggerDevAuthConfig | null {
  return swaggerDevAuthConfig;
}

export function resolveSwaggerDevAuthRole(apiKey?: string): 'client' | 'admin' | null {
  if (!swaggerDevAuthConfig || !apiKey) {
    return null;
  }

  if (apiKey === swaggerDevAuthConfig.adminApiKey) {
    return 'admin';
  }

  if (apiKey === swaggerDevAuthConfig.clientApiKey) {
    return 'client';
  }

  return null;
}

function escapeForJavaScript(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function buildSwaggerDevAuthScript(): string | null {
  if (!swaggerDevAuthConfig) {
    return null;
  }

  const clientKey = escapeForJavaScript(swaggerDevAuthConfig.clientApiKey);
  const adminKey = escapeForJavaScript(swaggerDevAuthConfig.adminApiKey);

  return `
(function () {
  var clientKey = '${clientKey}';
  var adminKey = '${adminKey}';

  function preauthorize() {
    if (!window.ui || typeof window.ui.preauthorizeApiKey !== 'function') {
      window.setTimeout(preauthorize, 100);
      return;
    }

    window.ui.preauthorizeApiKey('ClientApiKeyAuth', clientKey);
    window.ui.preauthorizeApiKey('AdminApiKeyAuth', adminKey);
    renderBanner();
  }

  function renderBanner() {
    var infoContainer = document.querySelector('.swagger-ui .information-container');
    if (!infoContainer || document.getElementById('swagger-dev-auth-banner')) {
      return;
    }

    var banner = document.createElement('section');
    banner.id = 'swagger-dev-auth-banner';
    banner.style.border = '2px solid #1f6feb';
    banner.style.borderRadius = '8px';
    banner.style.padding = '16px';
    banner.style.margin = '0 0 16px';
    banner.style.background = '#eff6ff';
    banner.innerHTML =
      '<h3 style="margin:0 0 8px;">Swagger Dev Authorization</h3>' +
      '<p style="margin:0 0 8px;">Dev-only Swagger API keys were applied automatically.</p>' +
      '<ul style="margin:0;padding-left:20px;">' +
      '<li><strong>Client API Key</strong> is attached to activation requests.</li>' +
      '<li><strong>Admin API Key</strong> is attached to promo code management and activation listing requests.</li>' +
      '<li>You can still override them via the <strong>Authorize</strong> dialog.</li>' +
      '</ul>';

    infoContainer.prepend(banner);
  }

  preauthorize();
})();
`.trim();
}
