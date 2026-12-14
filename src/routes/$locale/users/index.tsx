import { createFileRoute } from '@tanstack/react-router';

import { UsersPage } from '@/features/users/UsersPage';

export const Route = createFileRoute('/$locale/users/')({ component: UsersPage });
