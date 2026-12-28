# AGENTS.md — Power BI Control Center

> **Purpose:** This document defines the mandatory engineering, architectural, and implementation rules for every AI coding agent working in this repository.
>
> Agents MUST read and follow this document before making changes. These rules apply to the main agent, delegated agents, and subagents.

---

# 1. Project Identity

Power BI Control Center is an independent Power BI / Data Platform frontend application. It is NOT the CRM project.

### Project characteristics

- Frontend-only React application.
- Vite-based SPA.
- TypeScript strict mode.
- React Router for navigation.
- Tailwind CSS for styling.
- TanStack Query for server-state management.
- Axios through the centralized `Http` abstraction.
- `react-hook-form` and Zod for forms and validation.
- Zustand for global client-side state.
- `use-intl` for English and Persian internationalization.
- `react-toastify` for notifications.

### Important boundaries

- Do not introduce Next.js files, conventions, or server components.
- Do not implement backend functionality.
- Do not assume PBRS, SSAS, or LDAP integrations exist.
- Never represent demo fixtures or static sample data as live integrations.
- Preserve existing application behavior and domain rules.
- Read feature-specific `rule.md` files before changing domain behavior.

---

# 2. Instruction Hierarchy

Before working on a task, follow this order:

1. Read this root `AGENTS.md`.
2. Inspect the existing project structure and relevant implementation.
3. Read any closer `AGENTS.md` files in the target directory.
4. Read the nearest feature-specific `rule.md` or `SKILL.md`.
5. Read relevant engineering documentation from `.agents/docs/`.
6. Read and apply the required task-specific skills listed below.
7. Inspect existing implementations before introducing new abstractions.

## Required Implementation Skills

These skills are mandatory for relevant implementation and refactoring tasks. Agents must read their `SKILL.md`, follow relevant referenced guidance, and apply it in the implementation; installing or mentioning a skill alone is insufficient.

| Work                                                      | Required skills             | Local instructions                                                                             |
| --------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------- |
| Frontend React/TypeScript implementation and refactoring  | `frontend-navid`            | [Skill.md](.agents/skills/frontend-navid/Skill.md)                                             |
| Form state, fields, submission, and form refactoring      | `react-hook-form`           | [SKILL.md](.agents/skills/react-hook-form/SKILL.md)                                            |
| Form validation and schema changes                        | `react-hook-form` and `zod` | [React Hook Form](.agents/skills/react-hook-form/SKILL.md), [Zod](.agents/skills/zod/SKILL.md) |
| Feature API queries, mutations, caching, and invalidation | `react-query`               | [SKILL.md](.agents/skills/react-query/SKILL.md)                                                |

For all frontend React/TypeScript implementation and refactoring, read and actively apply `frontend-navid`, which documents Navid's coding conventions. Follow its guidance in the code you write or change; mentioning the skill without applying it is insufficient. Apply the other required skills below alongside it when relevant. The skill's current filename is `Skill.md` (case-sensitive).

For new forms or changes spanning form state and validation, apply both `react-hook-form` and `zod`.

Install missing skills from the repository root using the following project-local commands:

```bash
npx skills add https://github.com/pproenca/dot-skills --skill react-hook-form --agent codex --yes
npx skills add https://github.com/pproenca/dot-skills --skill zod --agent codex --yes
npx skills add https://github.com/mindrally/skills --skill react-query --agent codex --yes
```

Use the installed versions compatible with the project's dependencies. Adapt skill examples to this Vite application and its repository rules, including the shared `Http` transport, centralized endpoints and cache helpers, named feature hooks, internationalization, and protected shared components. Skill examples do not override these requirements or authorize unrelated dependency upgrades or migrations.

The `react-query` skill includes legacy React Query examples. Use the project's installed `@tanstack/react-query` v5 API and object-form hook options; do not copy legacy `react-query` imports, positional hook arguments, or obsolete options such as `cacheTime`. Preserve the existing Query Client and its centralized helpers.

### Documentation ownership

| Document           | Responsibility                               |
| ------------------ | -------------------------------------------- |
| Root `AGENTS.md`   | Global architecture and engineering rules    |
| Nested `AGENTS.md` | Rules specific to a directory                |
| Feature `rule.md`  | Business logic and domain constraints        |
| `.agents/docs/`    | Reusable technical implementation guidelines |

Do not duplicate global engineering rules inside feature documentation.

When discovering a durable business rule, update the nearest feature `rule.md`.

When discovering a reusable engineering convention, update the appropriate shared documentation.

---

# 3. Project Architecture

The project follows a feature-based architecture.

The architecture separates:

- Application infrastructure.
- Business-domain features.
- Shared UI components.
- Network infrastructure.
- Routing.
- Internationalization.

## 3.1. Current Project Structure

The following structure reflects the repository organization inspected for this project.

```text
src/
├── app/
│   ├── layouts/
│   │   ├── LocaleWorkSpace.tsx
│   │   ├── MainLayout.tsx
│   │   ├── Navbar.tsx
│   │   ├── NotFound.tsx
│   │   └── Sidebar.tsx
│   │
│   ├── providers/
│   │   └── WorkspaceProviders.tsx
│   │
│   ├── App.tsx
│   ├── locale.ts
│   ├── query-client.ts
│   └── router.tsx
│
├── components/
│
├── features/
│   ├── auth/
│   ├── charts/
│   ├── dashboards/
│   ├── data-flows/
│   ├── datasets/
│   ├── kpis/
│   └── users/
│
├── locales/
│
├── routes/
│
└── shared/
    ├── assets/
    ├── components/
    ├── hooks/
    ├── lib/
    ├── network/
    │   ├── http/
    │   ├── utils/
    │   ├── config.ts
    │   └── endpoints.ts
    │
    └── config.ts
```

This is the architectural reference, not permission to create missing files blindly.

Before adding files or directories, inspect the actual repository and follow its existing conventions.

## 3.2. Directory Ownership

### `src/app/`

Responsible for application initialization and global infrastructure.

Contains:

- Application composition.
- Router configuration.
- Application layouts.
- Global providers.
- Locale configuration.
- TanStack Query configuration.

Rules:

- Do not put feature-specific business logic here.
- Do not put feature-specific API calls here.
- Keep application initialization centralized.
- Avoid duplicate providers.
- Keep layouts responsible for structural UI.

### `src/features/`

Responsible for business-domain functionality.

Existing domains:

| Feature       | Responsibility                                         |
| ------------- | ------------------------------------------------------ |
| `auth/`       | Authentication and authorization-related functionality |
| `charts/`     | Chart functionality                                    |
| `dashboards/` | Dashboard functionality                                |
| `data-flows/` | Data-flow functionality                                |
| `datasets/`   | Dataset functionality                                  |
| `kpis/`       | KPI functionality                                      |
| `users/`      | User management                                        |

Each feature owns its business logic and feature-specific implementation.

Recommended internal organization:

```text
features/
└── feature-name/
    ├── api/
    │   ├── feature.api.ts
    │   └── feature.queries.ts
    │
    ├── components/
    ├── hooks/
    ├── types/
    ├── schemas/
    ├── utils/
    ├── constants/
    └── rule.md
```

This is a recommended pattern, not a mandatory directory structure.

Only introduce directories when they provide meaningful separation.

Rules:

- Keep feature-specific components inside their feature.
- Keep feature-specific hooks inside their feature.
- Keep feature API functions and query hooks inside their feature.
- Keep domain-specific types and validation schemas close to their owners.
- Avoid cross-feature dependencies where possible.
- Do not move unrelated feature code into `shared/`.

### `src/components/`

Responsible for application-level reusable UI compositions.

Use for components that are reusable across the application but are not necessarily low-level design primitives.

Before creating a component here, determine whether it belongs to a feature or `shared/components/`.

### `src/shared/`

Responsible for application-wide reusable infrastructure.

| Directory     | Ownership                         |
| ------------- | --------------------------------- |
| `assets/`     | Shared assets                     |
| `components/` | Shared UI components              |
| `hooks/`      | Application-wide reusable hooks   |
| `lib/`        | Shared integrations and libraries |
| `network/`    | HTTP and network infrastructure   |
| `config.ts`   | Shared application configuration  |

Rules:

- Shared functionality must not depend on a particular business feature.
- Feature-specific business logic must remain inside its feature.
- Avoid circular dependencies.
- Reuse existing shared implementations.

### `src/routes/`

Responsible for route definitions and route-level composition.

The project uses React Router.

Rules:

- Use existing React Router configuration and conventions.
- Keep route components lightweight.
- Route components should compose feature-level components.
- Extract complex UI and business logic into features.
- Preserve locale-aware navigation.
- Do not introduce TanStack Router or Next.js routing conventions.
- Do not manually manipulate browser history when React Router APIs are appropriate.

### `src/locales/`

Responsible for internationalization resources.

Rules:

- Preserve English and Persian translation parity.
- Do not hardcode user-facing translated strings.
- Follow the existing `use-intl` implementation.
- Preserve RTL/LTR behavior.
- Keep translation keys consistent and organized.

---

# 4. Component Architecture

Component placement must be based on ownership and reuse.

## 4.1. Component Ownership

Use this decision process before creating a component:

1. Is the component specific to one business feature?
   - Put it in `features/<feature>/components/`.

2. Is it a reusable application-wide UI component?
   - Put it in `shared/components/`.

3. Is it an application-level composition?
   - Consider `components/`.

4. Is it responsible for application structure?
   - Put it in `app/layouts/`.

Never create duplicate components without searching the existing implementation first.

## 4.2. Component Design Principles

- Prefer focused, composable components.
- Separate presentation from business logic.
- Keep state as close as possible to where it is used.
- Avoid unnecessary prop drilling.
- Use composition instead of excessive conditional rendering.
- Preserve accessibility.
- Support responsive layouts.
- Preserve existing design-system behavior.

## 4.3. Shared Component Protection

Shared UI components have a larger impact radius.

Before modifying an existing shared component:

1. Identify all its consumers.
2. Inspect its existing API and variants.
3. Check whether a feature-level wrapper or extension is sufficient.
4. Prefer a backward-compatible solution.
5. Explain the impact of any breaking change.

Do not modify the extracted shared loading skeleton under any circumstances.

Do not change existing shared design-system primitives, including atoms and molecules, without explicit approval.

If a task genuinely requires a change to a protected primitive, explain why and request approval before changing it.

---

# 5. TypeScript and Coding Conventions

## 5.1. TypeScript

- Strict TypeScript is mandatory.
- Never use `any`.
- Avoid unnecessary type assertions.
- Define explicit types for API responses and business models.
- Reuse existing interfaces and types.
- Avoid duplicate type definitions.
- Prefer narrowing and type guards over unsafe assertions.

## 5.2. Function Declarations

Use named function declarations for:

- React components.
- Custom hooks.
- Utility functions.

Examples:

```tsx
export function DashboardPage() {
  return <div />;
}

export function useDashboard() {
  // Hook implementation
}

export function formatDate() {
  // Utility implementation
}
```

Arrow functions are appropriate for:

- Event handlers.
- Callbacks.
- Array transformations.
- Inline functional expressions.

Apply these conventions consistently.

## 5.3. Component Props

Define component props using interfaces.

For file-local props:

```tsx
interface PropsType {
  title: string;
}

export function PageHeader({ title }: PropsType) {
  return <h1>{title}</h1>;
}
```

Use the `frontend-navid` convention of `PropsType` for file-local component props interfaces where possible. For exported component APIs, use descriptive names such as `DashboardCardProps`.

## 5.4. Exports

- Use named exports.
- Avoid default exports.
- Do not introduce barrel exports unnecessarily.
- Follow existing import conventions.

## 5.5. Hook Ordering

Within each component, organize hooks consistently:

1. React built-in hooks.
2. Third-party library hooks.
3. Application custom hooks.

All hooks must remain unconditional and at the top level of the component.

---

# 6. API and Network Architecture

Network communication must be centralized.

There must be one shared HTTP transport and one centralized endpoint registry.

## 6.1. Endpoint Definitions

Location:

`src/shared/network/endpoints.ts`

All frontend API routes must be defined as individually exported constants or parameterized functions.

Naming convention:

`API_<RESOURCE>_<ACTION>`

Examples:

```ts
export const API_LOGIN = '/auth/login/';
export const API_DATABASES_TABLES = '/database/tables/';
```

Rules:

- Define new endpoints before implementing feature API calls.
- Import endpoint definitions directly.
- Never construct endpoint paths inside feature components.
- Never repeat endpoint literals across feature modules.
- Reuse existing route builders for common prefixes and dynamic paths.
- Do not introduce endpoint objects or duplicate endpoint registries.

## 6.2. Base URL

Keep `/api` exclusively inside `VITE_API_BASE_URL`.

Example:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Endpoint constants must start after the base path.

Correct:

```ts
export const API_LOGIN = '/auth/login/';
```

Incorrect:

```ts
export const API_LOGIN = '/api/auth/login/';
```

The shared HTTP client is responsible for combining the base URL and endpoint.

Never introduce a second `/api` prefix.

## 6.3. Shared HTTP Client

Location:

`src/shared/network/http/http.ts`

Use the existing shared `Http` instance for ALL frontend HTTP requests, including authentication.

Feature API modules must use its typed methods:

- `get`
- `post`
- `put`
- `patch`
- `delete`

Use `request` or `getResponse` only when response status or headers are required.

Rules:

- Never use raw `fetch`.
- Never import Axios directly inside feature modules.
- Never create feature-specific Axios instances.
- Never implement token refresh independently inside a feature.
- Never duplicate authorization handling.
- Keep request and response interceptors centralized.
- Keep authentication, locale headers, timeout, and error handling centralized.
- Add transport methods to the shared HTTP layer when necessary.

The shared HTTP layer owns transport behavior. Feature API modules own feature-specific API operations.

## 6.4. Axios Configuration

Location:

`src/shared/network/config.ts`

Define shared Axios configuration in `API_CONFIG`.

Rules:

- The shared `Http` instance must apply `API_CONFIG`.
- Network-wide defaults belong in `API_CONFIG`.
- Do not duplicate network configuration in feature modules.
- Keep request-specific options and dynamic headers in the shared HTTP layer.

---

# 7. TanStack Query Architecture

TanStack Query is the single source of truth for server-state management.

Before implementing or refactoring feature API queries, mutations, caching, or invalidation, read and apply the required `react-query` skill from Section 2.

All feature API query operations must be implemented through named custom hooks in the corresponding feature API module.

## 7.1. Feature API Hooks

Follow existing naming conventions:

- `useGet...`
- `usePost...`
- `usePut...`
- `usePatch...`
- `useDelete...`

Example:

```ts
export function useGetDashboard() {
  return useQuery({
    queryKey: [KEY_DASHBOARD],
    queryFn: () => dashboardApi.getDashboard(),
  });
}
```

The example is illustrative. Follow the actual existing query-key structure and API response types.

Rules:

- Pages must not define feature API queries inline.
- Components must consume feature-level query hooks.
- Keep API communication separate from rendering.
- Use mutations for server-side modifications.
- Handle loading, success, and error states consistently.
- Invalidate or update relevant queries after successful mutations.

## 7.2. Query Key Naming

All query key constants must use:

`KEY_` + uppercase snake case.

Examples:

```ts
KEY_USER_PROFILE;
KEY_DASHBOARD_LIST;
KEY_DATABASES_TABLES;
```

Rules:

- Reuse the same query-key constant wherever a query is accessed or invalidated.
- Avoid duplicated query-key strings.
- Keep related query keys organized by feature.
- Follow existing parameterized query-key patterns when applicable.

## 7.3. Central Query Client

Location:

`src/app/query-client.ts`

Use the existing application Query Client core for shared cache operations.

Import the exported helpers when appropriate:

- `invalidateQueries`
- `removeQueries`
- `resetQueries`
- `prefetchQuery`
- `clearAllCache`

Do not create feature-local QueryClient instances.

For standard invalidation, removal, reset, prefetch, and cache-clearing operations, use the centralized helpers instead of independently accessing the QueryClient through `useQueryClient`.

Do not bypass the established cache-management architecture.

---

# 8. State Management

Separate server state from client state.

### Server state

Use TanStack Query for:

- API data.
- Caching.
- Server mutations.
- Loading and error states.
- Query synchronization.

### Client state

Use React state for local component behavior.

Use Zustand for application-wide client state when necessary.

Rules:

- Do not duplicate server state in Zustand.
- Avoid unnecessary global state.
- Keep temporary UI state local.
- Do not introduce another state-management library without justification.

---

# 9. Forms and Validation

Before implementing or refactoring forms, read and apply the required `react-hook-form` skill from Section 2. Apply the `zod` skill for validation and schema changes, and both skills when creating a form.

Use:

- `react-hook-form` for form state.
- Zod for validation, integrated with React Hook Form through `zodResolver` from `@hookform/resolvers/zod`.
- Existing form components and shared form utilities.

Rules:

- Keep validation schemas separate from presentation when appropriate.
- Reuse existing validation utilities.
- Avoid duplicating validation logic.
- Preserve existing error-message behavior.
- Integrate validation messages with internationalization.
- Do not bypass form-level validation with scattered manual checks.
- Keep form input and validated output types aligned with the Zod schema, including any transformations.
- Preserve existing validation behavior when refactoring; keep schema migrations scoped to the requested work.

---

# 10. Internationalization

The application supports English and Persian.

Both languages must remain functionally equivalent.

Rules:

- Every new UI text must have an English and Persian translation.
- Every changed UI text must update both languages.
- Follow the existing `use-intl` implementation.
- Never hardcode user-facing strings.
- Preserve RTL and LTR layout behavior.
- Do not assume that a layout suitable for English is automatically suitable for Persian.
- Test long translated strings and mixed-language content where relevant.

Do not introduce `next-intl` or another internationalization library.

---

# 11. Styling and Design System

Tailwind CSS is the styling system.

## 11.1. Design Tokens

Before creating or modifying a design:

1. Read the existing `tokens.css`.
2. Identify available design tokens.
3. Reuse existing tokens.
4. Use Tailwind utilities based on those tokens.
5. Avoid introducing arbitrary colors, spacing, and typography values when an existing token applies.

`tokens.css` is the source of truth for design-system values.

Do not independently invent a new color palette or spacing system.

## 11.2. Styling Rules

- Use Tailwind CSS consistently.
- Preserve existing responsive breakpoints.
- Preserve RTL/LTR support.
- Reuse shared design-system components.
- Avoid duplicated styles.
- Avoid unnecessary inline styles.
- Avoid fixed dimensions when content or translations can grow.
- Keep visual behavior consistent across features.

## 11.3. Design Implementation

When implementing a Figma design:

- Match hierarchy, spacing, typography, and alignment.
- Preserve existing component ownership.
- Reuse current design-system components.
- Implement responsive behavior.
- Include loading, empty, error, and interactive states.
- Preserve existing API and permission behavior.
- Do not copy generated prototype code directly into production.

---

# 12. Permissions and Security

Preserve existing permission boundaries.

Rules:

- Inspect existing permission utilities before implementing access checks.
- Reuse centralized permission logic.
- Do not duplicate permission checks across unrelated components.
- Do not assume that hiding a UI element is sufficient authorization.
- Preserve existing authentication and token handling.
- Do not expose credentials or secrets.
- Do not introduce mock authorization behavior as a replacement for existing logic.

---

# 13. Loading, Error, and Empty States

Every data-driven feature must account for:

- Loading.
- Success.
- Empty results.
- API errors.
- Permission-related states where applicable.

Rules:

- Reuse existing loading components.
- Preserve the extracted shared loading skeleton without modifications.
- Do not create competing skeleton implementations without justification.
- Use consistent error presentation.
- Use `react-toastify` for notifications following existing patterns.
- Do not scatter notification and error-handling logic throughout presentation components.

---

# 14. Business Logic Documentation

Domain behavior must be documented separately from global engineering rules.

Before changing business behavior:

1. Find the nearest feature `rule.md` or `SKILL.md`.
2. Read its contents.
3. Identify existing constraints and workflows.
4. Preserve established behavior.
5. Update the documentation when introducing or discovering durable rules.

Feature rules should document:

- Business conditions.
- Validation rules.
- Workflow decisions.
- API assumptions.
- Permission requirements.
- Edge cases.
- Data dependencies.
- Expected behavior.

Do not put feature-specific business rules in the root `AGENTS.md`.

Never silently invent backend contracts or domain behavior.

---

# 15. Reference Documentation

Shared engineering documentation lives in:

`.agents/docs/`

Read only the documents relevant to the task.

| Document                   | When to read                                   |
| -------------------------- | ---------------------------------------------- |
| `api-and-data-fetching.md` | API endpoints, HTTP, TanStack Query, mutations |
| `component-patterns.md`    | Component creation and composition             |
| `forms.md`                 | Forms, validation, React Hook Form, Zod        |
| `hooks-and-utils.md`       | Custom hooks and utilities                     |
| `table-component.md`       | Tables, pagination, table actions              |
| `tailwind-layouts.md`      | Tailwind, responsive layouts, RTL/LTR          |

Do not use Next.js-specific documentation for this Vite application.

If a relevant guide is missing, follow existing repository implementations instead of inventing a convention.

---

# 16. Standard Agent Workflow

Every implementation task must follow this workflow.

## Phase 1 — Understand

- Understand the requested behavior.
- Identify the affected feature.
- Identify relevant routes and components.
- Identify API dependencies.
- Identify permission requirements.
- Identify relevant domain rules.
- Identify required implementation skills from Section 2.

## Phase 2 — Inspect

Before creating files:

- Inspect the feature directory.
- Inspect similar existing implementations.
- Inspect reusable components.
- Inspect existing hooks.
- Inspect API modules and endpoint definitions.
- Inspect relevant types and schemas.
- Inspect translations.
- Inspect relevant design tokens.
- Read and apply `frontend-navid` before editing frontend React/TypeScript code, along with the required skills and relevant referenced guidance for forms, schemas, or feature API hooks.

Do not make architectural decisions based only on filenames.

## Phase 3 — Plan

Determine:

- Which existing files should be modified.
- Which new files are genuinely necessary.
- Where each new file belongs.
- Which shared abstractions can be reused.
- Whether API endpoints or translations are needed.
- Whether domain documentation needs updating.

For tasks involving multiple architectural areas, establish a clear implementation plan before editing.

## Phase 4 — Implement

- Follow existing conventions.
- Apply the required skills to the implementation while preserving repository architecture and domain rules.
- Keep changes focused.
- Preserve existing behavior.
- Reuse shared infrastructure.
- Keep business logic within its feature.
- Keep components focused.
- Preserve type safety.
- Add matching translations.
- Update domain rules when necessary.

## Phase 5 — Verify

Run checks appropriate to the change.

At minimum, for structural changes:

```bash
npm run check-types
npm run build
```

For other changes:

- Run targeted linting when available.
- Run relevant tests when available.
- Verify affected routes.
- Verify API integration.
- Verify loading, error, and empty states.
- Verify English and Persian translations.
- Verify RTL/LTR behavior.

Do not claim a check passed if it was not executed.

## Phase 6 — Report

At the end of the task, report:

1. What was implemented.
2. Which files were created or modified.
3. Which architectural conventions were followed.
4. Which API/data sources were used.
5. Which verification commands were executed.
6. Any remaining limitations or backend dependencies.

---

# 17. Git and Repository Safety

- Preserve unrelated working-tree changes.
- Never overwrite another developer's work.
- Never revert unrelated modifications.
- Do not modify Husky configuration.
- Do not modify ESLint configuration.
- Do not modify Prettier configuration.
- Do not modify protected shared primitives without approval.
- Avoid broad automated refactors.
- Keep changes scoped to the task.

If existing errors prevent safe implementation, report them and distinguish pre-existing errors from newly introduced ones.

---

# 18. Subagent and Parallel Work Rules

When delegating work:

- Every subagent must follow this root `AGENTS.md`.
- Pass the relevant feature `rule.md` and technical documentation to the subagent.
- Assign clear file ownership.
- Avoid having multiple agents modify the same shared component.
- Do not allow parallel agents to independently create duplicate abstractions.
- Require subagents to report their modified files and verification results.
- The main agent must review all delegated changes before considering the task complete.

The main agent remains responsible for architectural consistency.

---

# 19. Prohibited Practices

Unless explicitly approved:

- Do not introduce Next.js architecture.
- Do not implement backend services.
- Do not use raw `fetch`.
- Do not import Axios directly into feature modules.
- Do not create additional HTTP clients.
- Do not duplicate API endpoint definitions.
- Do not define feature API queries inline in pages.
- Do not create additional QueryClient instances.
- Do not introduce a second internationalization library.
- Do not use `any`.
- Do not hardcode translated UI text.
- Do not represent fixtures as live integrations.
- Do not modify the extracted shared loading skeleton.
- Do not modify protected atoms or molecules.
- Do not change project tooling configurations.
- Do not refactor unrelated functionality.
- Do not introduce new dependencies without justification.

---

# 20. Final Engineering Principles

When making architectural or implementation decisions, prioritize:

1. Correct business behavior.
2. Existing project conventions.
3. Existing reusable implementations.
4. Clear separation of responsibilities.
5. Type safety.
6. Maintainability.
7. Accessibility.
8. Performance.
9. Minimal and focused changes.

If two rules conflict, follow the more specific project or feature instruction, unless it violates a mandatory security or repository-wide constraint. If the conflict cannot be resolved, explain it before proceeding.

**The ultimate objective is to make every new implementation feel like a natural extension of the existing Power BI Control Center codebase, not an independently designed implementation.**
