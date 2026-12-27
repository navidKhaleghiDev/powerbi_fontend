import { globalHandlersIntegration, init } from '@sentry/browser';

// Never send errors from localhost, customer appliances or unrecognized hosts.
const environments: Record<string, string> = {
  'bi.npd-co.com': 'production',
  'bi-dev.npd-co.com': 'development',
};
const environment = environments[window.location.hostname];

if (environment && window.location.protocol === 'https:') {
  init({
    // Public, write-only project DSN. No API credentials are used by the browser.
    dsn: 'https://f00ea287c0e13fbe2a46e40bbcba2210@sentry.npd-co.com/8',
    environment,
    defaultIntegrations: false,
    integrations: [globalHandlersIntegration()],
    sendClientReports: false,
    maxBreadcrumbs: 0,
    beforeSend(event) {
      const values = event.exception?.values;
      if (!values?.length) return null;
      return {
        event_id: event.event_id,
        type: event.type,
        timestamp: event.timestamp,
        platform: 'javascript',
        environment,
        level: event.level,
        exception: {
          values: values.map((error) => ({
            type: error.type || 'Error',
            value: 'Exception details withheld',
            stacktrace: {
              frames: (error.stacktrace?.frames || []).map((frame) => ({
                filename: frame.filename
                  ?.split(/[?#]/)[0]
                  .split('/')
                  .pop()
                  ?.replace(/[^a-zA-Z0-9._-]/g, '_'),
                function: frame.function,
                lineno: frame.lineno,
                colno: frame.colno,
                in_app: frame.in_app,
              })),
            },
          })),
        },
      };
    },
  });
}
