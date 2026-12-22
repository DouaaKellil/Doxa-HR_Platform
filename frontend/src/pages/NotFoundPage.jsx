import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/common/PageTransition';

function NotFoundPage() {
  return (
    <PageTransition>
      <section className="placeholder-page">
        <h1>404 — Page Not Found</h1>
        <p>The requested route does not exist.</p>
        <Link to="/login" className="placeholder-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to login
        </Link>
      </section>
    </PageTransition>
  );
}

export default NotFoundPage;
