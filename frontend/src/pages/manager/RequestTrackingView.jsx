import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Edit3, Search } from 'lucide-react';
import { RECRUITMENT_STEPS, STATUS_META } from './managerData';

function RequestTrackingView({
  requests,
  selectedRequestId,
  onSelectRequest,
  onCompleteRequest,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return requests;
    return requests.filter(
      (req) =>
        req.title.toLowerCase().includes(query) ||
        req.id.toLowerCase().includes(query) ||
        req.location.toLowerCase().includes(query)
    );
  }, [requests, searchQuery]);

  const activeRequest =
    filteredRequests.find((r) => r.id === selectedRequestId) ||
    filteredRequests[0] ||
    null;

  return (
    <div>
      <header className="mgr-header">
        <div>
          <h1 className="mgr-title">Request tracking</h1>
          <p className="mgr-subtitle">
            Monitor all 9 recruitment stages and the complete decision log for
            each request.
          </p>
        </div>
      </header>

      <div className="mgr-track-layout">
        <section className="mgr-card" aria-label="Requests list">
          <div className="mgr-search-wrap" style={{ marginBottom: 12 }}>
            <Search size={14} className="mgr-search-icon" />
            <input
              type="search"
              className="mgr-input mgr-search-input"
              style={{ width: '100%' }}
              placeholder="Filter by title, ID, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {filteredRequests.length === 0 ? (
            <div className="mgr-empty" style={{ padding: '24px 12px' }}>
              <div className="mgr-empty-title">No requests found</div>
              <p>Try a different search term.</p>
            </div>
          ) : (
            <div className="mgr-track-list">
              {filteredRequests.map((req) => {
                const meta = STATUS_META[req.status] || STATUS_META.Draft;
                const isSelected = activeRequest?.id === req.id;
                return (
                  <button
                    key={req.id}
                    type="button"
                    className={`mgr-track-item ${
                      isSelected ? 'is-selected' : ''
                    }`}
                    onClick={() => onSelectRequest(req.id)}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <span className="mgr-req-name">{req.title}</span>
                      <span className={`mgr-pill ${meta.key}`}>
                        <span className="mgr-pill-dot" />
                        {meta.label}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--mgr-muted)',
                        marginTop: 4,
                      }}
                    >
                      {req.id} · {req.location} · {req.positions} pos.
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--mgr-purple)',
                        marginTop: 4,
                        fontWeight: 500,
                      }}
                    >
                      {req.currentStepLabel === '—'
                        ? 'Closed at Step 2'
                        : `Step ${req.currentStepLabel}`}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="mgr-card" aria-label="Selected request details">
          {!activeRequest ? (
            <div className="mgr-empty">
              <div className="mgr-empty-title">Select a request</div>
              <p>Choose a hiring request on the left to inspect its progress.</p>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <div>
                  <h2 className="mgr-card-title" style={{ marginBottom: 4 }}>
                    {activeRequest.title}
                  </h2>
                  <p className="mgr-hint">
                    {activeRequest.id} · {activeRequest.location} ·{' '}
                    {activeRequest.positions}{' '}
                    {activeRequest.positions > 1 ? 'positions' : 'position'} ·
                    Submitted: {activeRequest.submittedDate}
                  </p>
                </div>

                {(activeRequest.status === 'Info requested' ||
                  activeRequest.status === 'Draft') && (
                  <button
                    type="button"
                    className={`mgr-btn ${
                      activeRequest.status === 'Info requested'
                        ? 'mgr-btn-amber'
                        : 'mgr-btn-primary'
                    } mgr-btn-sm`}
                    onClick={() => onCompleteRequest(activeRequest.id)}
                  >
                    <Edit3 size={14} />
                    {activeRequest.status === 'Info requested'
                      ? 'Complete request'
                      : 'Edit draft'}
                  </button>
                )}
              </div>

              {activeRequest.status === 'Info requested' && (
                <div className="mgr-callout" role="alert">
                  <AlertCircle
                    size={18}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <div>
                    <strong>HR needs your input:</strong> {activeRequest.hrNote}
                  </div>
                </div>
              )}

              {activeRequest.status === 'Declined' && activeRequest.hrNote && (
                <div
                  className="mgr-callout"
                  style={{
                    backgroundColor: '#fef3f2',
                    borderColor: '#f5c2c0',
                    color: '#912018',
                  }}
                >
                  <AlertCircle
                    size={18}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <div>
                    <strong>Declined by HR:</strong> {activeRequest.hrNote}
                  </div>
                </div>
              )}

              <h3
                style={{
                  fontFamily: 'var(--mgr-font-serif)',
                  fontSize: 15,
                  color: 'var(--mgr-navy)',
                }}
              >
                9-stage recruitment pipeline
              </h3>
              <div className="mgr-stepper">
                {RECRUITMENT_STEPS.map((step) => {
                  const isDeclinedAtStep =
                    activeRequest.status === 'Declined' && step.id === 2;
                  const isDone =
                    activeRequest.currentStep > step.id &&
                    activeRequest.status !== 'Declined';
                  const isCurrent = activeRequest.currentStep === step.id;

                  let stateClass = '';
                  if (isDeclinedAtStep) stateClass = 'is-blocked';
                  else if (isCurrent) stateClass = 'is-current';
                  else if (isDone) stateClass = 'is-done';

                  return (
                    <div key={step.id} className={`mgr-step ${stateClass}`}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <span className="mgr-step-name">
                          {step.id} · {step.short}
                        </span>
                        {isDone && (
                          <CheckCircle2 size={14} color="#1f9d63" />
                        )}
                        {isCurrent && (
                          <Clock size={14} color="var(--mgr-purple)" />
                        )}
                        {isDeclinedAtStep && (
                          <AlertCircle size={14} color="#d92d20" />
                        )}
                      </div>
                      <div className="mgr-step-owner">{step.owner}</div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: '1px solid var(--mgr-border)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: 16,
                }}
              >
                <div>
                  <div className="mgr-label" style={{ marginBottom: 6 }}>
                    Essential skills
                  </div>
                  <div className="mgr-chip-list" style={{ marginTop: 0 }}>
                    {activeRequest.essentialSkills.length > 0 ? (
                      activeRequest.essentialSkills.map((skill) => (
                        <span key={skill} className="mgr-pill essential">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="mgr-hint">None listed</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="mgr-label" style={{ marginBottom: 6 }}>
                    Acquirable after hiring
                  </div>
                  <div className="mgr-chip-list" style={{ marginTop: 0 }}>
                    {activeRequest.acquirableSkills.length > 0 ? (
                      activeRequest.acquirableSkills.map((skill) => (
                        <span key={skill} className="mgr-pill acquirable">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="mgr-hint">None listed</span>
                    )}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: '1px solid var(--mgr-border)',
                }}
              >
                <h3
                  style={{
                    fontFamily: 'var(--mgr-font-serif)',
                    fontSize: 15,
                    color: 'var(--mgr-navy)',
                  }}
                >
                  Decision history
                </h3>
                <div className="mgr-timeline">
                  {activeRequest.decisions.map((decision) => (
                    <div key={decision.id} className="mgr-timeline-item">
                      <div className="mgr-timeline-head">
                        Step {decision.step} · {decision.action}
                      </div>
                      <div className="mgr-timeline-meta">
                        {decision.author} — {decision.date}
                      </div>
                      {decision.note && (
                        <div className="mgr-timeline-note">{decision.note}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default RequestTrackingView;
