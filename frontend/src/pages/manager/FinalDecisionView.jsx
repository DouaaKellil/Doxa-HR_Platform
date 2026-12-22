import { useState } from 'react';
import { Check, CheckCircle2, CircleAlert, ShieldCheck, UserRound } from 'lucide-react';

function FinalDecisionView({ candidates, onSubmit }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [reason, setReason] = useState('');
  const [noHire, setNoHire] = useState(false);
  const finalCandidates = candidates.filter((candidate) => candidate.stage.toLowerCase().includes('final decision'));
  const postCount = 1;
  const ready = reason.trim() && (selectedIds.length > 0 || noHire) && selectedIds.length <= postCount;

  const toggleCandidate = (id) => {
    setNoHire(false);
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < postCount ? [...current, id] : current);
  };

  const submit = () => {
    if (!ready) return;
    onSubmit(selectedIds, reason.trim());
    setReason(''); setNoHire(false); setSelectedIds([]);
  };

  return <section className="mgr-final-view">
    <header className="mgr-final-header"><div><div className="mgr-kicker">STEP 9 · CO-VALIDATION</div><h1>Final decision</h1><p>Compare the evaluation evidence and record your position for HR.</p></div><span className="mgr-final-badge"><CircleAlert size={14} /> Awaiting your position</span></header>
    <div className="mgr-final-context"><span className="mgr-final-context-icon"><UserRound size={17} /></span><div><span>OPEN RECRUITMENT</span><b>Support engineer</b><small>REQ-2026-009 · Commercial & Sales · 1 position</small></div><span className="mgr-final-reviewers"><i /> HR position is pending</span></div>
    <div className="mgr-final-section-title"><div><h2>Candidate comparison</h2><p>Select one candidate or choose no hire. Your reason is required.</p></div><span>{selectedIds.length} of {postCount} selected</span></div>
    <div className="mgr-final-candidates">{finalCandidates.map((candidate) => <article className={`mgr-final-candidate ${selectedIds.includes(candidate.id) ? 'is-selected' : ''}`} key={candidate.id}><label className="mgr-final-select"><input type="checkbox" checked={selectedIds.includes(candidate.id)} onChange={() => toggleCandidate(candidate.id)} disabled={!selectedIds.includes(candidate.id) && selectedIds.length >= postCount} /><span><Check size={12} /></span></label><div className="mgr-final-person"><div className="mgr-final-avatar">{candidate.initials}</div><div><b>{candidate.name}</b><small>Evaluation score · {candidate.overallScore} / 5</small></div></div><div className="mgr-final-summary"><span>RECRUITER SUMMARY</span><p>{candidate.recruiterSummary}</p></div><div className="mgr-final-evidence"><span>ASSESSOR RECOMMENDATIONS</span>{candidate.evaluators.map((review) => <div key={review.name}><b>{review.name}</b><span>{review.score} · {review.recommendation}</span></div>)}</div><div className="mgr-final-criteria">{candidate.criteriaScores.map((criterion) => <div key={criterion.label}><span>{criterion.label}</span><b>{criterion.score.toFixed(1)}</b></div>)}</div></article>)}</div>
    <button className={`mgr-no-hire ${noHire ? 'selected' : ''}`} onClick={() => { setSelectedIds([]); setNoHire(true); }}><span>{noHire && <i />}</span><b>Do not hire anyone</b><small>Close the recruitment without selecting a candidate</small></button>
    <div className="mgr-final-reason"><label htmlFor="manager-final-reason">Your decision reason <span>Required</span></label><textarea id="manager-final-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain the evidence behind your position…" /></div>
    <footer className="mgr-final-submit"><span><ShieldCheck size={15} /> The HR team must record the same position before the decision can be finalized.</span><button type="button" disabled={!ready} onClick={submit}><CheckCircle2 size={15} /> Submit position to HR</button></footer>
  </section>;
}

export default FinalDecisionView;
