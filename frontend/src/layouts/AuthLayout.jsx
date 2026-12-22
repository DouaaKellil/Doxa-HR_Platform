import { Outlet } from 'react-router-dom';

// Empty layout foundation for future authentication pages.
function AuthLayout() {
  return (
    <main className="layout-shell">
      <Outlet />
    </main>
  );
}

export default AuthLayout;
