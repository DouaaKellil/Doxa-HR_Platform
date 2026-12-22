import { Outlet, useLocation } from 'react-router-dom';
import AssistantBubble from '../components/common/AssistantBubble';
import NotificationCenter from '../components/common/NotificationCenter';

// Empty layout foundation for future authenticated role pages.
function DashboardLayout() {
  const location = useLocation();
  const managerPage = location.pathname.startsWith('/manager');
  const hrPage = location.pathname.startsWith('/hr');
  const headerNotificationPage = ['/internal-evaluator', '/external-evaluator', '/recruiter'].some((path) => location.pathname.startsWith(path));
  return (
    <main className="layout-shell">
      <Outlet />
      <AssistantBubble />
      {!managerPage && !hrPage && !headerNotificationPage && <NotificationCenter />}
    </main>
  );
}

export default DashboardLayout;

