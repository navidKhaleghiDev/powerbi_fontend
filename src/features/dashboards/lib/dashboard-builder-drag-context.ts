import { createContext } from 'react';

import type { BuilderItemType } from './dashboard-builder-form';
import type { DashboardLayout } from './dashboard-layout';

export const BuilderDragPreviewContext = createContext<{
  type: BuilderItemType;
  layout: DashboardLayout;
  keyboard?: boolean;
} | null>(null);
