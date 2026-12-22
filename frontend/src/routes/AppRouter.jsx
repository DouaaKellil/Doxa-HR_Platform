import { AnimatePresence } from 'motion/react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import LoginPage from '../pages/auth/LoginPage';
import ExternalEvaluatorPage from '../pages/external-evaluator/ExternalEvaluatorPage';
import HrPage from '../pages/hr/HrPage';
import InternalEvaluatorPage from '../pages/internal-evaluator/InternalEvaluatorPage';
import ManagerPage from '../pages/manager/ManagerPage';
import NotFoundPage from '../pages/NotFoundPage';
import RecruiterPage from '../pages/recruiter/RecruiterPage';

function AppRouter() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<DashboardLayout />}>
          <Route path="/manager" element={<ManagerPage />} />
          <Route path="/hr" element={<HrPage />} />
          <Route path="/recruiter" element={<RecruiterPage />} />
          <Route
            path="/internal-evaluator"
            element={<InternalEvaluatorPage />}
          />
          <Route
            path="/external-evaluator"
            element={<ExternalEvaluatorPage />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AnimatePresence>
  );
}

export default AppRouter;
