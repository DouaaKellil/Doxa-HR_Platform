import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';

function ShortlistReviewView({ candidates, onDecision }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [requestFilter, setRequestFilter] = useState('All');
  const [reasonDrafts, setReasonDrafts] = useState({});
  const [reasonErrors, setReasonErrors] = useState({});

  const requestOptions = useMemo(() => {
    const map = new Map();
    candidates.forEach((c) => {
      if (!map.has(c.requestId)) map.set(c.requestId, c.requestTitle);
    });
    return Array.from(map.entries());
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return candidates.filter((cand) => {
      if (requestFilter !== 'All' && cand.requestId !== requestFilter) {
        return false;
      }
      if (!query) return true;
      return (
        cand.name.toLowerCase().includes(query) ||
        cand.requestTitle.toLowerCase().includes(query) ||
        cand.stage.toLowerCase().includes(query)
      );
    });
  }, [candidates, searchQuery, requestFilter]);

  const handleAction = (candidateId, decisionLabel) => {
    const note = (reasonDrafts[candidateId] || '').trim();
    if (decisionLabel !== 'Approved' && !note) {
      setReasonErrors((prev) => ({
        ...prev,
        [candidateId]:
          'Please document your reason before declining or requesting extra evaluation.',
      }));
      return;
    }

    setReasonErrors((prev) => ({ ...prev, [candidateId]: '' }));
    onDecision(candidateId, decisionLabel, note);
  };

  return (
    <div>
      <header className="mgr-header">
        <div>
          <h1 className="mgr-title">Shortlist review</h1>
          <p className="mgr-subtitle">
            Provide screening input (Step 6) and co-approve final hiring
            decisions with HR (Step 9).
          </p>
        </div>
        <div className="mgr-toolbar">
          <div className="mgr-search-wrap">
            <Search size={14} className="mgr-search-icon" />
            <input
              type="search"
              className="mgr-input mgr-search-input"
              placeholder="Search candidates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="mgr-select"
            value={requestFilter}
            onChange={(e) => setRequestFilter(e.target.value)}
            aria-label="Filter by request"
          >
            <option value="All">All requests</option>
            {requestOptions.map(([id, title]) => (
              <option key={id} value={id}>
                {title} ({id})
              </option>
            ))}
          </select>
        </div>
      </header>

      {filteredCandidates.length === 0 ? (
        <div className="mgr-card mgr-empty">
          <div className="mgr-empty-title">No candidates match</div>
          <p>Adjust your search or request filter to view shortlisted profiles.</p>
        </div>
      ) : (
        <div className="mgr-candidate-grid">
          {filteredCandidates.map((cand) => {
            const recommendations = new Set(
              cand.evaluators.map((ev) => ev.recommendation)
            );
            const hasDivergence = recommendations.size > 1;
            const decisionPillClass =
              cand.managerDecision === 'Approved'
                ? 'approved'
                : cand.managerDecision === 'Rejected'
                ? 'declined'
                : 'info';

            return (
              <article
                key={cand.id}
                className="mgr-card mgr-candidate-card"
              >
                <div className="mgr-cand-header">
                  <div className="mgr-cand-id">
                    <div className="mgr-avatar" style={{ width: 42, height: 42 }}>
                      {cand.initials}
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: 'var(--mgr-font-serif)',
                          fontSize: 18,
                          fontWeight: 700,
                          color: 'var(--mgr-navy)',
                        }}
                      >
                        {cand.name}
                      </div>
                      <div className="mgr-hint">
                        {cand.requestTitle} · {cand.stage}
                      </div>
                    </div>
                  </div>
                  <span className="mgr-score-badge">
                    {cand.overallScore.toFixed(1)}/5
                  </span>
                </div>

                <p style={{ fontSize: 13.5, color: 'var(--mgr-text)' }}>
                  {cand.recruiterSummary}
                </p>

                {hasDivergence && (
                  <div className="mgr-divergence-note" role="note">
                    <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                    <span>
                      Differing evaluator recommendations — review comments
                      below before co-approving.
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {cand.criteriaScores.map((crit) => (
                    <div key={crit.label}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12.5,
                        }}
                      >
                        <span>{crit.label}</span>
                        <strong>{crit.score.toFixed(1)}</strong>
                      </div>
                      <div className="mgr-bar-track">
                        <div
                          className="mgr-bar-fill"
                          style={{ width: `${(crit.score / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {cand.evaluators.map((ev) => (
                    <div key={ev.name} className="mgr-eval-box">
                      <div className="mgr-eval-box-head">
                        <span>
                          {ev.name}{' '}
                          <span className="mgr-hint">({ev.role})</span>
                        </span>
                        <span
                          className={`mgr-pill ${
                            ev.recommendation === 'Hire' ||
                            ev.recommendation === 'Advance'
                              ? 'approved'
                              : 'info'
                          }`}
                        >
                          {ev.recommendation} · {ev.score.toFixed(1)}
                        </span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--mgr-muted)' }}>
                        {ev.comment}
                      </p>
                    </div>
                  ))}
                </div>

                {cand.managerDecision ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingTop: 12,
                      borderTop: '1px solid var(--mgr-border)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <span className={`mgr-pill ${decisionPillClass}`}>
                        <span className="mgr-pill-dot" />
                        Your decision: {cand.managerDecision}
                      </span>
                      {cand.managerReason && (
                        <p className="mgr-hint" style={{ marginTop: 6 }}>
                          Note: {cand.managerReason}
                        </p>
                      )}
                    </div>
                    <span className="mgr-hint">Recorded for HR co-approval</span>
                  </div>
                ) : (
                  <div
                    style={{
                      paddingTop: 12,
                      borderTop: '1px solid var(--mgr-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <textarea
                      rows={2}
                      className={`mgr-textarea ${
                        reasonErrors[cand.id] ? 'has-error' : ''
                      }`}
                      placeholder="Document your comment or reason (required if declining or requesting extra evaluation)..."
                      value={reasonDrafts[cand.id] || ''}
                      onChange={(e) => {
                        setReasonDrafts((prev) => ({
                          ...prev,
                          [cand.id]: e.target.value,
                        }));
                        if (reasonErrors[cand.id]) {
                          setReasonErrors((prev) => ({
                            ...prev,
                            [cand.id]: '',
                          }));
                        }
                      }}
                    />
                    {reasonErrors[cand.id] && (
                      <span className="mgr-error-text">
                        {reasonErrors[cand.id]}
                      </span>
                    )}
                    <div
                      style={{
                        display: 'flex',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        className="mgr-btn mgr-btn-primary mgr-btn-sm"
                        onClick={() => handleAction(cand.id, 'Approved')}
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        className="mgr-btn mgr-btn-secondary mgr-btn-sm"
                        onClick={() =>
                          handleAction(cand.id, 'Extra evaluation requested')
                        }
                      >
                        <RotateCcw size={14} /> Extra evaluation
                      </button>
                      <button
                        type="button"
                        className="mgr-btn mgr-btn-danger mgr-btn-sm"
                        onClick={() => handleAction(cand.id, 'Rejected')}
                      >
                        <XCircle size={14} /> Decline
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ShortlistReviewView;
