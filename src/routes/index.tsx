import { createFileRoute, redirect } from '@tanstack/react-router';

import { readWorkspaceLocale } from '@/app/locale';

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // TanStack Router uses this thrown value to redirect to the preferred locale.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({
      to: '/$locale',
      params: { locale: readWorkspaceLocale() },
      replace: true,
    });
  },
});
