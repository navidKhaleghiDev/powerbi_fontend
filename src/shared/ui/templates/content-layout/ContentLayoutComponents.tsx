import { notFound } from '@tanstack/react-router';
import { createContext, useContext, type ComponentPropsWithoutRef, type ReactNode } from 'react';

interface ContentLayoutProps<T = unknown> extends Omit<
  ComponentPropsWithoutRef<'div'>,
  'children'
> {
  data?: T;
  children?: ReactNode | ((data: NonNullable<T>) => ReactNode);
  isLoading?: boolean;
  isError?: boolean;
  isNotFound?: boolean;
  loadingFallback?: ReactNode;
  errorFallback?: ReactNode;
}

interface MainContentProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'> {
  title?: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
}

interface PreviewSidebarProps extends Omit<ComponentPropsWithoutRef<'aside'>, 'title'> {
  title: ReactNode;
  status?: ReactNode;
}

interface PreviewItemProps extends Omit<ComponentPropsWithoutRef<'section'>, 'title'> {
  title?: ReactNode;
}

const MainContentContext = createContext<Pick<MainContentProps, 'title' | 'icon' | 'description'>>(
  {},
);

export function ContentLayoutRoot<T>({
  children,
  data,
  className = '',
  isLoading = false,
  isError = false,
  isNotFound = false,
  loadingFallback,
  errorFallback,
  ...rest
}: ContentLayoutProps<T>) {
  if (isLoading) {
    return loadingFallback ?? null;
  }

  if (isError) {
    if (errorFallback !== undefined) {
      return errorFallback;
    }

    throw new Error('ContentLayout failed to load');
  }

  if (isNotFound) {
    throw Object.assign(new Error('Content not found'), notFound());
  }

  let content: ReactNode;

  if (typeof children === 'function') {
    if (data == null) {
      throw Object.assign(new Error('Content not found'), notFound());
    }

    content = children(data);
  } else {
    content = children;
  }

  return (
    <div
      {...rest}
      className={`grid w-full min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_auto] ${className} `}
    >
      {content}
    </div>
  );
}

export function Stepper({ children, className = '', ...rest }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...rest}
      className={`min-w-0 rounded-xl bg-surface-default xl:col-span-full ${className} `}
    >
      {children}
    </div>
  );
}

export function ContentFooter({
  children,
  className = '',
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
  return (
    <div {...rest} className={`col-span-full min-w-0 ${className}`}>
      {children}
    </div>
  );
}

export function MainContentRoot({
  children,
  className = '',
  title,
  icon,
  description,
  ...rest
}: MainContentProps) {
  return (
    <MainContentContext.Provider value={{ title, icon, description }}>
      <div {...rest} className={`flex min-w-0 flex-col gap-4 xl:col-start-1 ${className} `}>
        {children}
      </div>
    </MainContentContext.Provider>
  );
}

export function ContentHeader({
  children,
  className = '',
  ...rest
}: ComponentPropsWithoutRef<'header'>) {
  return (
    <header {...rest} className={`min-w-0 ${className}`}>
      {children}
    </header>
  );
}

export function ContentBody({
  children,
  className = '',
  ...rest
}: ComponentPropsWithoutRef<'div'>) {
  const { title, icon, description } = useContext(MainContentContext);

  return (
    <div
      {...rest}
      className={`min-w-0 rounded-xl border border-border-subtle bg-surface-default p-3 sm:p-5 ${className} `}
    >
      {(title != null || description != null) && (
        <ContentHeader className="mb-6 space-y-2">
          {title != null && (
            <div className="flex items-center gap-2">
              {icon != null && (
                <span aria-hidden="true" className="shrink-0 text-icon-secondary">
                  {icon}
                </span>
              )}

              <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
            </div>
          )}

          {description != null && <div className="text-sm text-text-secondary">{description}</div>}
        </ContentHeader>
      )}

      {children}
    </div>
  );
}

export function PreviewSidebar({
  children,
  title,
  status,
  className = '',
  ...rest
}: PreviewSidebarProps) {
  return (
    <aside
      {...rest}
      className={`w-full min-w-0 space-y-4 rounded-xl border border-border-subtle bg-surface-default p-4 xl:sticky xl:top-4 xl:col-start-2 xl:w-78 xl:self-start ${className} `}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-text-primary">{title}</h2>

        {status != null && <div className="text-xs text-text-secondary">{status}</div>}
      </header>

      {children}
    </aside>
  );
}

export function PreviewItem({ children, title, className = '', ...rest }: PreviewItemProps) {
  return (
    <section
      {...rest}
      className={`min-w-0 space-y-3 rounded-lg bg-surface-raised p-3 ${className} `}
    >
      {title != null && (
        <h3 className="border-b border-border-subtle pb-3 text-sm font-medium text-text-secondary">
          {title}
        </h3>
      )}

      {children}
    </section>
  );
}
