import { createFileRoute } from '@tanstack/react-router';

import { UserEditRoute } from '@/features/users/UserFormPage';

export const Route = createFileRoute('/$locale/users/$userId')({ component: UserEditRoute });
