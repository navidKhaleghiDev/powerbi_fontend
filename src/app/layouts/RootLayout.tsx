import { Outlet } from '@tanstack/react-router';

export function RootLayout() {
  return (
    <div className="font-sans">
      <Outlet />
    </div>
  );
}
