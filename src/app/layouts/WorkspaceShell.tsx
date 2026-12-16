import { WorkspaceHeader } from '@/app/layouts/WorkspaceHeader';
import { WorkspaceSidebar } from '@/app/layouts/WorkspaceSidebar';

import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  editor?: boolean;
  create?: boolean;
}
export function WorkspaceShell({ children, editor = false, create = false }: Props) {
  return (
    <div
      className={
        editor
          ? 'workspace-editor-shell'
          : create
            ? 'workspace-stage is-kpi-create'
            : 'workspace-stage'
      }
    >
      <WorkspaceHeader />
      {editor ? (
        <main id="workspace-content" className="netbi-editor-main" tabIndex={-1}>
          {children}
        </main>
      ) : (
        <div className="workspace-window">
          <main id="workspace-content" tabIndex={-1} className="workspace-page">
            {children}
          </main>
        </div>
      )}
      <WorkspaceSidebar />
    </div>
  );
}
