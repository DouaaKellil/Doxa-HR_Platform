import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react';
import { MANAGER_PROFILE, STATUS_META } from './managerData';

const PAGE_SIZE = 5;

function ManagerDashboard({
  requests,
  activities,
  onNewRequest,
  onCompleteRequest,
  onInspectRequest,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({
    key: 'submittedSort',
    direction: 'desc',
  });
  const [currentPage, setCurrentPage] = useState(1);

  const openRequestsCount = useMemo(
    () =>
      requests.filter(
        (req) => req.status !== 'Declined' && req.status !== 'Draft'
      ).length,
    [requests]
  );

  const awaitingHrCount = useMemo(
    () =>
      requests.filter(
        (req) => req.currentStep === 2 && req.status === 'Approved'
      ).length ||
      requests.filter((req) => req.status === 'Approved' && req.currentStep <= 2)
        .length ||
      requests.filter((req) => req.currentStep === 2 && req.status === 'In progress')
        .length ||
      requests.filter((req) => req.status === 'Info requested').length,
    [requests]
  );

  const needsInputRequests = useMemo(
    () => requests.filter((req) => req.status === 'Info requested'),
    [requests]
  );

  const primaryReturnedRequest = needsInputRequests[0] || null;

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests
      .filter((req) => {
        if (statusFilter !== 'All' && req.status !== statusFilter) return false;
        if (!query) return true;
        return (
          req.title.toLowerCase().includes(query) ||
          req.location.toLowerCase().includes(query) ||
          req.id.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const { key, direction } = sortConfig;
        const mult = direction === 'asc' ? 1 : -1;
        if (key === 'positions' || key === 'currentStep') {
          return (a[key] - b[key]) * mult;
        }
        return String(a[key] || '').localeCompare(String(b[key] || '')) * mult;
      });
  }, [requests, searchQuery, statusFilter, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRequests = filteredRequests.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  };

  const handleFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setCurrentPage(1);
  };

  return (
    <div>
      <header className="mgr-header">
        <div>
          <h1 className="mgr-title">Good morning, {MANAGER_PROFILE.firstName}</h1>
          <p className="mgr-subtitle">
            Follow every hiring request without calling HR.
          </p>
        </div>
        <div className="mgr-header-actions">
          <button
            type="button"
            className="mgr-btn mgr-btn-primary"
            onClick={onNewRequest}
          >
            <Plus size={16} />
            New request
          </button>
        </div>
      </header>

      <section className="mgr-kpi-grid" aria-label="Manager summary metrics">
        <article className="mgr-kpi-card">
          <div className="mgr-kpi-label">Open requests</div>
          <div className="mgr-kpi-value">{openRequestsCount}</div>
          <div className="mgr-kpi-note">1 started this week</div>
        </article>

        <article className="mgr-kpi-card">
          <div className="mgr-kpi-label">Awaiting HR</div>
          <div className="mgr-kpi-value">{awaitingHrCount}</div>
          <div className="mgr-kpi-note">Submitted 2 days ago</div>
        </article>

        <article className="mgr-kpi-card">
          <div className="mgr-kpi-label">Needs your input</div>
          <div className="mgr-kpi-value">{needsInputRequests.length}</div>
          <div className="mgr-kpi-note">
            {needsInputRequests.length > 0
              ? 'HR asked for details'
              : 'All caught up'}
          </div>
        </article>

        <article className="mgr-kpi-card">
          <div className="mgr-kpi-label">Positions filled (2026)</div>
          <div className="mgr-kpi-value">5</div>
          <div className="mgr-kpi-note">vs 3 in 2025</div>
        </article>
      </section>

      <div className="mgr-dash-grid">
        <section className="mgr-card" aria-label="My requests">
          <div className="mgr-table-head">
            <h2 className="mgr-card-title" style={{ marginBottom: 0 }}>
              My requests
            </h2>
            <div className="mgr-toolbar">
              <div className="mgr-search-wrap">
                <Search size={14} className="mgr-search-icon" />
                <input
                  type="search"
                  className="mgr-input mgr-search-input"
                  placeholder="Search requests..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  aria-label="Search requests"
                />
              </div>
              <select
                className="mgr-select"
                value={statusFilter}
                onChange={handleFilterChange}
                aria-label="Filter by status"
              >
                <option value="All">All statuses</option>
                {Object.keys(STATUS_META).map((statusKey) => (
                  <option key={statusKey} value={statusKey}>
                    {statusKey}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {paginatedRequests.length === 0 ? (
            <div className="mgr-empty">
              <div className="mgr-empty-title">No matching requests</div>
              <p>Try adjusting your search or status filter.</p>
            </div>
          ) : (
            <div className="mgr-table-wrap">
              <table className="mgr-table">
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        className="mgr-sort-btn"
                        onClick={() => handleSort('title')}
                      >
                        Request <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>Location</th>
                    <th>
                      <button
                        type="button"
                        className="mgr-sort-btn"
                        onClick={() => handleSort('positions')}
                      >
                        Pos. <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="mgr-sort-btn"
                        onClick={() => handleSort('submittedSort')}
                      >
                        Submitted <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="mgr-sort-btn"
                        onClick={() => handleSort('currentStep')}
                      >
                        Current step <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRequests.map((req) => {
                    const meta = STATUS_META[req.status] || STATUS_META.Draft;
                    return (
                      <tr
                        key={req.id}
                        className="is-clickable"
                        onClick={() =>
                          req.status === 'Info requested' ||
                          req.status === 'Draft'
                            ? onCompleteRequest(req.id)
                            : onInspectRequest(req.id)
                        }
                      >
                        <td>
                          <span className="mgr-req-name">{req.title}</span>
                          <span className="mgr-req-id">{req.id}</span>
                        </td>
                        <td>{req.location}</td>
                        <td>{req.positions}</td>
                        <td>{req.submittedDate}</td>
                        <td>{req.currentStepLabel}</td>
                        <td>
                          <span className={`mgr-pill ${meta.key}`}>
                            <span className="mgr-pill-dot" />
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mgr-pagination">
            <span>
              Showing {paginatedRequests.length} of {filteredRequests.length}{' '}
              requests
            </span>
            <div className="mgr-page-controls">
              <button
                type="button"
                className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <span>
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </section>

        <aside className="mgr-side-stack">
          {primaryReturnedRequest && (
            <div className="mgr-alert-card" role="status">
              <div>
                <div className="mgr-alert-title">
                  HR returned &ldquo;{primaryReturnedRequest.title}&rdquo;
                </div>
                <p className="mgr-alert-text">
                  This is not a refusal. Complete{' '}
                  {primaryReturnedRequest.missingFields.length || 2} fields so HR
                  can approve.
                </p>
              </div>
              <button
                type="button"
                className="mgr-btn mgr-btn-amber mgr-btn-sm"
                onClick={() => onCompleteRequest(primaryReturnedRequest.id)}
              >
                Complete request
              </button>
            </div>
          )}

          <section className="mgr-card" aria-label="Latest activity">
            <h2 className="mgr-card-title">Latest activity</h2>
            {activities.length === 0 ? (
              <p className="mgr-hint">No recent activity yet.</p>
            ) : (
              <div className="mgr-activity-list">
                {activities.slice(0, 6).map((item) => (
                  <div key={item.id} className="mgr-activity-item">
                    <span
                      className={`mgr-activity-dot ${
                        item.type === 'warning'
                          ? 'is-warning'
                          : item.type === 'neutral'
                          ? 'is-neutral'
                          : ''
                      }`}
                    />
                    <div>
                      <div className="mgr-activity-title">{item.title}</div>
                      <div className="mgr-activity-meta">{item.meta}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default ManagerDashboard;
