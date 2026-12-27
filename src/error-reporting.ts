import {
  addBreadcrumb,
  addEventProcessor,
  browserTracingIntegration,
  feedbackIntegration,
  globalHandlersIntegration,
  httpClientIntegration,
  init,
  makeFetchTransport,
  replayIntegration,
} from '@sentry/browser';

const hosts: Record<string, string> = {
  'bi.npd-co.com': 'production',
  'bi-dev.npd-co.com': 'development',
};
const application = 'bi-ui';
const release = import.meta.env.VITE_SENTRY_RELEASE;
const modules = new Set(
  'dashboard overview workspaces workspace users reports sales invoices orders finance products projects tasks worklogs settings analytics leads contacts rules alerts devices profile licenses license api v1 v2 auth login'.split(
    ' ',
  ),
);

// Keep only known route segments. Never carry URL parameters, names or record IDs.
function route(path: string) {
  return (
    path
      .split('/')
      .filter(Boolean)
      .filter((p) => !['fa', 'en'].includes(p))
      .slice(0, 4)
      .map((p) => (modules.has(p) ? p : '_'))
      .join('/') || 'home'
  );
}

function configure() {
  const environment = hosts[window.location.hostname];
  if (!environment || window.location.protocol !== 'https:') return;
  const page = () => route(window.location.pathname);
  const api = /^https:\/\/(?:bi\.npd-co\.com|bi-dev\.npd-co\.com)\/api(?:\/|$)/;
  const apiPath = (raw?: string) => {
    try {
      const url = new URL(raw || '', window.location.origin);
      return api.test(url.href) ? route(url.pathname) : undefined;
    } catch {
      return undefined;
    }
  };
  const safeFile = (file?: string) => {
    if (!file) return undefined;
    try {
      const url = new URL(file, window.location.origin);
      if (
        url.origin === window.location.origin &&
        /^\/(?:assets|_next\/static)\/[\w./%[\]()-]+\.js$/.test(url.pathname)
      ) {
        return url.origin + url.pathname;
      }
    } catch {
      return undefined;
    }
    return undefined;
  };
  // One random identifier per tab. No account IDs, emails or customer data.
  let sessionId: string = window.crypto.randomUUID();
  try {
    const key = 'npd-reporting-session';
    const value = sessionStorage.getItem(key);
    if (value && /^[0-9a-f-]{36}$/.test(value)) sessionId = value;
    else sessionStorage.setItem(key, sessionId);
  } catch {
    /* Storage restrictions should not interrupt the application. */
  }
  const browser =
    ['Edg', 'Firefox', 'Chrome', 'Safari'].find((name) =>
      navigator.userAgent.includes(`${name}/`),
    ) || 'Other';
  const safeType = (type?: string) => (type && /^[\w.]{1,60}$/.test(type) ? type : 'Error');
  const allowedReplay = () =>
    !window.location.search &&
    !window.location.hash &&
    !window.location.hostname.startsWith('desk') &&
    /^(home|dashboard|overview)$/.test(page());
  let replayAllowed = allowedReplay();
  const checkLocation = () => {
    if (!allowedReplay()) replayAllowed = false;
    addBreadcrumb({ category: 'navigation', message: page() });
  };
  const releaseName =
    release && /^[a-f0-9]{8,40}$/.test(release) ? `${application}@${release}` : undefined;
  const feedback = feedbackIntegration({
    showName: false,
    showEmail: false,
    enableScreenshot: false,
    showBranding: false,
    triggerLabel: 'گزارش مشکل',
    formTitle: 'گزارش مشکل',
    submitButtonLabel: 'ارسال',
    cancelButtonLabel: 'لغو',
    messageLabel: 'شرح مشکل',
    messagePlaceholder: 'اطلاعات شخصی، گذرواژه یا اطلاعات مشتری را وارد نکنید.',
    successMessageText: 'گزارش شما ارسال شد.',
  });
  const integrations: Array<
    | ReturnType<typeof globalHandlersIntegration>
    | ReturnType<typeof replayIntegration>
    | ReturnType<typeof httpClientIntegration>
    | ReturnType<typeof browserTracingIntegration>
    | typeof feedback
  > = [
    globalHandlersIntegration(),
    browserTracingIntegration(),
    httpClientIntegration({ failedRequestStatusCodes: [[500, 599]], failedRequestTargets: [api] }),
    feedback,
  ];
  if (replayAllowed)
    integrations.push(
      replayIntegration({
        maskAllInputs: true,
        maskAllText: true,
        blockAllMedia: true,
        block: [
          'input',
          'textarea',
          '[contenteditable]',
          'iframe',
          'video',
          'canvas',
          'table',
          '[data-private]',
          '[data-sentry-block]',
          '[role="grid"]',
          '[role="dialog"]',
        ],
        maskAttributes: [
          'title',
          'aria-label',
          'alt',
          'placeholder',
          'value',
          'data-value',
          'href',
          'src',
        ],
        networkCaptureBodies: false,
        networkDetailAllowUrls: [],
        stickySession: false,
        useCompression: false,
        maxReplayDuration: 120000,
        beforeAddRecordingEvent: () => null,
        beforeErrorSampling: () => replayAllowed && allowedReplay(),
      }),
    );
  init({
    dsn: 'https://f00ea287c0e13fbe2a46e40bbcba2210@sentry.npd-co.com/8',
    environment,
    release: releaseName,
    defaultIntegrations: false,
    integrations,
    sendClientReports: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      frameContextLines: 0,
    },
    maxBreadcrumbs: 20,
    tracesSampleRate: environment === 'production' ? 0.05 : 0.15,
    traceLifecycle: 'static',
    tracePropagationTargets: [api],
    replaysSessionSampleRate: replayAllowed ? 0.01 : 0,
    replaysOnErrorSampleRate: replayAllowed ? 1 : 0,
    transport(options) {
      const transport = makeFetchTransport(options);
      return {
        flush: (timeout) => transport.flush(timeout),
        send(envelope) {
          const items = envelope[1];
          if (
            items.some(
              ([item]) => item.type === 'replay_event' || item.type === 'replay_recording',
            ) &&
            (!replayAllowed || !allowedReplay())
          )
            return Promise.resolve({});
          return transport.send(envelope);
        },
      };
    },
    beforeBreadcrumb(crumb) {
      if (!['navigation', 'ui.click'].includes(crumb.category || '')) return null;
      return { category: crumb.category, message: crumb.message, timestamp: crumb.timestamp };
    },
    beforeSend(event) {
      const errors = event.exception?.values;
      if (!errors?.length) return null;
      const endpoint = apiPath(event.request?.url);
      const status = Number(event.contexts?.response?.status_code);
      const pathname = page();
      // The SDK uses this tag to flush the replay buffer on sampled errors.
      const id = event.tags?.replayId;
      const replayId = typeof id === 'string' && /^[a-f0-9]{32}$/.test(id) ? id : undefined;
      const trace = event.contexts?.trace;
      return {
        event_id: event.event_id,
        type: event.type,
        level: event.level,
        timestamp: event.timestamp,
        platform: 'javascript',
        environment,
        release: releaseName,
        user: { id: sessionId },
        breadcrumbs: event.breadcrumbs,
        tags: {
          'browser.name': browser,
          ...(replayId && replayAllowed ? { replayId } : {}),
          page: pathname,
          module: pathname.split('/')[0],
          ...(endpoint && status >= 500 ? { api: endpoint, status: String(status) } : {}),
          ...(event.tags?.boundary === 'react' ? { boundary: 'react' } : {}),
        },
        contexts: {
          ...(trace
            ? {
                trace: {
                  trace_id: trace.trace_id,
                  span_id: trace.span_id,
                  parent_span_id: trace.parent_span_id,
                },
              }
            : {}),
          ...(replayId && replayAllowed ? { replay: { replay_id: replayId } } : {}),
        },
        ...(endpoint && status >= 500 ? { fingerprint: ['http', endpoint, String(status)] } : {}),
        debug_meta: event.debug_meta,
        exception: {
          values: errors.map((error) => ({
            type: endpoint && status >= 500 ? 'APIError' : safeType(error.type),
            value:
              endpoint && status >= 500
                ? `HTTP ${status} · ${endpoint}`
                : 'Exception details withheld',
            stacktrace: {
              frames: (error.stacktrace?.frames || []).map((frame) => ({
                filename: safeFile(frame.filename),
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
    beforeSendTransaction(event) {
      const trace = event.contexts?.trace;
      const pathname = page();
      return {
        type: event.type,
        event_id: event.event_id,
        platform: event.platform,
        timestamp: event.timestamp,
        start_timestamp: event.start_timestamp,
        environment,
        release: releaseName,
        transaction: pathname,
        measurements: event.measurements,
        tags: { 'browser.name': browser, page: pathname, module: pathname.split('/')[0] },
        contexts: trace
          ? {
              trace: {
                trace_id: trace.trace_id,
                span_id: trace.span_id,
                parent_span_id: trace.parent_span_id,
                op: trace.op,
                status: trace.status,
              },
            }
          : {},
        spans: (event.spans || []).map((span) => ({
          trace_id: span.trace_id,
          span_id: span.span_id,
          parent_span_id: span.parent_span_id,
          start_timestamp: span.start_timestamp,
          timestamp: span.timestamp,
          op: span.op,
          status: span.status,
          description: apiPath(String(span.data?.url || '')) || span.op,
          data: { 'http.response.status_code': span.data?.['http.response.status_code'] },
        })),
      };
    },
  });
  addEventProcessor((event) => {
    if (event.type === 'feedback' && event.contexts?.feedback) {
      const feedbackContext = event.contexts.feedback;
      return {
        ...event,
        request: undefined,
        user: undefined,
        extra: undefined,
        contexts: {
          feedback: {
            message: typeof feedbackContext.message === 'string' ? feedbackContext.message : '',
            url: `${window.location.origin}/${page()}`,
            source: 'widget',
          },
        },
      };
    }
    return event;
  });
  window.addEventListener('popstate', checkLocation);
  window.addEventListener('hashchange', checkLocation);
  let previousLocation = window.location.href;
  function checkLocationIfChanged() {
    if (previousLocation !== window.location.href) {
      previousLocation = window.location.href;
      checkLocation();
    }
  }
  const navigation = new MutationObserver(checkLocationIfChanged);
  navigation.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (target instanceof Element) {
        const role = target.closest('button,a,[role=button]')?.tagName;
        if (role) addBreadcrumb({ category: 'ui.click', message: `${role} · ${page()}` });
      }
    },
    true,
  );
}
if (typeof window !== 'undefined') {
  try {
    configure();
  } catch {
    /* Optional reporting must never block the application. */
  }
}
