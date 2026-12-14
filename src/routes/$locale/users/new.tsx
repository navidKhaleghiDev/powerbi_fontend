import { createFileRoute } from '@tanstack/react-router';

import { UserFormPage } from '@/features/users/UserFormPage';

export const Route = createFileRoute('/$locale/users/new')({ component: UserFormPage });
