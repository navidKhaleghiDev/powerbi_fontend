import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/datasource/semantic-layer')({ component: Outlet });
