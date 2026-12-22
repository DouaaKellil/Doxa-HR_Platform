import { useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, Clock3, LayoutDashboard, LogOut, Menu, RotateCcw, Search, Send, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import PageTransition from '../../components/common/PageTransition';
import NotificationCenter from '../../components/common/NotificationCenter';
import AnimatedSidebarButton from '../../components/common/AnimatedSidebarButton';
import '../hr/RolePages.css';

const team = [
  { name: 'Mehdi Kaci', initials: 'MK', skills: ['Data analysis', 'SQL & data modeling'], next: 'Tue, Dec 22 · 9:30 AM', load: 3, tone: 'violet' },
  { name: 'Amel Said', initials: 'AS', skills: ['Communication', 'Customer focus', 'Problem solving'], next: 'Tue, Dec 22 · 2:00 PM', load: 2, tone: 'blue' },
  { name: 'Riad Cherif', initials: 'RC', skills: ['Data analysis', 'Communication'], next: 'Wed, Dec 23 · 10:00 AM', load: 4, tone: 'amber' },
  { name: 'Lyes Hamidi', initials: 'LH', skills: ['Data analysis', 'SQL & data modeling'], next: 'Wed, Dec 23 · 11:00 AM', load: 2, tone: 'green' },
];
const initialInterviews = [
  { id: 'ENT-042', candidate: 'Sarah Amrani', role: 'Senior Data Analyst', date: 'Tue, Dec 22', time: '9:30 AM', kind: 'Technical interview', status: 'Needs confirmation', evaluators: ['Mehdi Kaci', 'Amel Said'], criteria: ['Data analysis', 'SQL & data modeling', 'Communication'] },
  { id: 'ENT-043', candidate: 'Yacine Khellaf', role: 'Customer Experience Manager', date: 'Wed, Dec 23', time: '2:00 PM', kind: 'Scenario exercise', status: 'Needs scheduling', evaluators: ['Amel Said'], criteria: ['Problem solving', 'Customer focus'] },
  { id: 'ENT-038', candidate: 'Meriem Benali', role: 'Senior Data Analyst', date: 'Needs rescheduling', time: 'Time not set', kind: 'Technical interview', status: 'Evaluator withdrew', evaluators: [], criteria: ['Data analysis', 'SQL & data modeling'], replacement: true },
];
const timeSlots = [
  { id: 'slot-a', day: 'TUESDAY, DEC 22', time: '9:30 – 10:30 AM', evaluator: 'Mehdi Kaci' },
  { id: 'slot-b', day: 'TUESDAY, DEC 22', time: '2:00 – 3:00 PM', evaluator: 'Amel Said' },
  { id: 'slot-c', day: 'WEDNESDAY, DEC 23', time: '10:00 – 11:00 AM', evaluator: 'Riad Cherif' },
];

function InternalEvaluatorPage() {
  const [section, setSection] = useState('Overview');
  const [interviews, setInterviews] = useState(initialInterviews);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [chosenSlots, setChosenSlots] = useState([]);
  const [toast, setToast] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [week, setWeek] = useState(0);
  const showToast = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3200); };
  const pending = interviews.filter((item) => item.status !== 'Scheduled').length;
  const filtered = useMemo(() => interviews.filter((item) => `${item.candidate} ${item.role}`.toLowerCase().includes(query.toLowerCase())), [interviews, query]);
  const covered = (interview) => interview.criteria.every((criterion) => interview.evaluators.some((name) => team.find((person) => person.name === name)?.skills.includes(criterion)));
  const assign = (interviewId, names) => {
    setInterviews((rows) => rows.map((row) => row.id === interviewId ? { ...row, evaluators: names, status: row.status === 'Needs scheduling' && names.length ? 'Needs confirmation' : row.status } : row));
  };
  const proposeSlots = () => {
    if (!selected || chosenSlots.length < 2) return;
    const candidate = selected.candidate;
    setInterviews((rows) => rows.map((row) => row.id === selected.id ? { ...row, status: 'Slots proposed', date: chosenSlots.map((id) => timeSlots.find((slot) => slot.id === id)?.day.replace(', ', ' ')).join(' / '), time: `${chosenSlots.length} options`, replacement: false } : row));
    setSelected(null); setChosenSlots([]); showToast(`Time options prepared for ${candidate}.`);
  };
  const nav = [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Scheduling', icon: CalendarClock, badge: pending }, { label: 'Evaluator team', icon: Users }, { label: 'Availability', icon: CalendarDays }];
  const weekLabel = week === 0 ? 'Dec 21 – 27, 2026' : week > 0 ? 'Dec 28, 2026 – Jan 3, 2027' : 'Dec 14 – 20, 2026';

  return <PageTransition><div className="role-shell internal-evaluator-shell">
    {mobileNav && <button className="role-backdrop" onClick={() => setMobileNav(false)} aria-label="Close menu" />}
    <aside className={`role-sidebar ${mobileNav ? 'open' : ''}`}>
      <div className="role-brand"><span className="role-brand-mark">D</span><span>doxa</span></div>
      <div className="role-sidebar-label">INTERVIEW COORDINATION</div>
      <div className="role-role-tag"><span className="role-avatar internal-avatar">AS</span><span><b>Amel Said</b><small>Internal evaluator</small></span></div>
      <div className="role-nav-label">YOUR WORKSPACE</div>
      <nav className="role-nav">{nav.map((item) => <AnimatedSidebarButton key={item.label} {...item} active={section === item.label} onClick={() => { setSection(item.label); setMobileNav(false); }} layoutId="internal-evaluator-nav" />)}</nav>
      <div className="role-sidebar-bottom"><span className="sidebar-footer-avatar role-avatar internal-avatar">AS</span><span className="sidebar-profile-copy"><b>Amel Said</b><small>Internal evaluator</small></span><button className="role-logout" aria-label="Log out" title="Log out" onClick={() => { localStorage.removeItem('doxa_token'); sessionStorage.removeItem('doxa_token'); window.location.assign('/login'); }}><LogOut size={15} /></button></div>
    </aside>
    <main className="role-main"><header className="role-topbar"><button className="role-mobile-toggle" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={20} /></button><span className="role-topbar-wordmark">DOXA</span><div className="role-breadcrumb">{section}</div><div className="role-header-tools"><NotificationCenter inline /><span className="role-topbar-role">Internal evaluator</span></div></header>
      <div className="role-content"><div className="role-page-heading"><div><div className="role-overline">COORDINATION WORKSPACE · INTERNAL EVALUATOR</div><h1>{section === 'Overview' ? 'Move interviews forward' : section}<span className="heading-period">.</span></h1><p>Coordinate the right people, time slots, and evaluation criteria.</p></div>{section !== 'Availability' && <button className="role-secondary-btn" onClick={() => setSection('Availability')}><CalendarDays size={15} /> View availability</button>}</div>
      <section className="role-stat-grid"><article className="role-stat-card"><span className="stat-icon violet"><CalendarClock size={17} /></span><span className="stat-trend neutral">Needs attention</span><b>{interviews.filter((row) => row.status === 'Needs scheduling' || row.replacement).length}</b><small>Interviews to schedule</small><span className="stat-line violet-line" /></article><article className="role-stat-card"><span className="stat-icon amber"><CircleAlert size={17} /></span><span className="stat-trend warning">Rescheduling</span><b>{interviews.filter((row) => row.replacement).length}</b><small>Evaluator withdrawals</small><span className="stat-line amber-line" /></article><article className="role-stat-card"><span className="stat-icon blue"><Users size={17} /></span><span className="stat-trend neutral">This week</span><b>{team.length}</b><small>Available evaluators</small><span className="stat-line blue-line" /></article><article className="role-stat-card"><span className="stat-icon green"><CheckCircle2 size={17} /></span><span className="stat-trend neutral">Ready to send</span><b>{interviews.filter((row) => row.status === 'Slots proposed').length}</b><small>Slot proposals prepared</small><span className="stat-line green-line" /></article></section>
      {(section === 'Overview' || section === 'Scheduling') && <section className="role-section"><div className="role-section-heading"><div><div className="role-section-title"><h2>{section === 'Scheduling' ? 'Scheduling queue' : 'Interviews to coordinate'}</h2><span className="role-count amber-count">{pending}</span><span className="role-live"><i /> PRIORITIES</span></div><p>Assign evaluators, confirm criterion coverage, then offer two or three time options.</p></div><div className="role-search internal-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search candidates" /></div></div>
        <div className="coordinator-list">{filtered.map((item) => <article className={`coordinator-card ${item.replacement ? 'needs-replan' : ''}`} key={item.id}><div className="coordinator-card-top"><span className={`journey-icon ${item.replacement ? 'amber' : 'violet'}`}>{item.replacement ? <RotateCcw size={16} /> : <CalendarClock size={16} />}</span><div className="coordinator-person"><b>{item.candidate}</b><small>{item.role} · {item.id}</small></div><span className={`type-pill ${item.replacement ? 'pill-amber' : item.status === 'Slots proposed' ? 'pill-green' : 'pill-blue'}`}><i />{item.replacement ? 'Needs rescheduling' : item.status}</span></div>
          <div className="coordinator-meta"><span><CalendarDays size={13} />{item.date} · {item.time}</span><span><Clock3 size={13} />{item.kind}</span><span className="coordinator-evaluator"><Users size={13} />{item.evaluators.length ? item.evaluators.join(' · ') : 'No evaluators assigned'}</span></div>
          <div className="coordinator-card-bottom"><div className="coverage-area"><span>CRITERIA TO COVER</span><div>{item.criteria.map((criterion) => <i key={criterion}>{criterion}</i>)}</div></div><div className="evaluator-assignment"><span>ASSIGN EVALUATORS <small>Choose everyone needed to cover the criteria.</small></span><div>{team.map((person) => { const assigned = item.evaluators.includes(person.name); return <button type="button" key={person.name} className={assigned ? 'assigned' : ''} aria-pressed={assigned} title={person.skills.join(', ')} onClick={() => assign(item.id, assigned ? item.evaluators.filter((name) => name !== person.name) : [...item.evaluators, person.name])}>{assigned && <Check size={12} />}{person.name}</button>; })}</div><small className={covered(item) ? 'coverage-ready' : 'coverage-missing'}>{covered(item) ? 'All criteria are covered.' : `Still needs: ${item.criteria.filter((criterion) => !item.evaluators.some((name) => team.find((person) => person.name === name)?.skills.includes(criterion))).join(', ')}`}</small></div><button className="role-primary-btn compact" disabled={!item.evaluators.length || !covered(item)} onClick={() => { setSelected(item); setChosenSlots([]); }}>{item.replacement ? <><RotateCcw size={14} /> Reschedule</> : <><CalendarClock size={14} /> Propose time slots</>}</button></div>
          {!covered(item) && <div className="replan-warning"><CircleAlert size={14} /> Assign evaluators whose skills cover each criterion before proposing times.</div>}
        </article>)}</div>{filtered.length === 0 && <div className="role-empty-state">No interviews match your search.</div>}</section>}
      {section === 'Evaluator team' && <section className="role-section"><div className="role-section-heading"><div><div className="role-section-title"><h2>Evaluator team</h2><span className="role-count">{team.length}</span></div><p>Review expertise and active interview load before assigning a panel.</p></div></div><div className="evaluator-roster">{team.map((person) => <article className="evaluator-roster-card" key={person.name}><div className={`role-avatar ${person.tone}`}>{person.initials}</div><div className="roster-main"><b>{person.name}</b><span>Internal evaluator</span><div className="roster-skills">{person.skills.map((skill) => <i key={skill}>{skill}</i>)}</div></div><div className="roster-availability"><span>NEXT AVAILABLE</span><b><i />{person.next}</b></div><div className="roster-load"><span>ACTIVE LOAD</span><b>{person.load} interviews</b></div></article>)}</div></section>}
      {section === 'Availability' && <section className="role-section"><div className="role-section-heading"><div><div className="role-section-title"><h2>Team availability</h2><span className="role-live"><i /> LIVE VIEW</span></div><p>Compare team schedules and find shared interview windows.</p></div><div className="calendar-controls"><button onClick={() => setWeek((value) => value - 1)} aria-label="Previous week"><ChevronLeft size={16} /></button><b>{weekLabel}</b><button onClick={() => setWeek((value) => value + 1)} aria-label="Next week"><ChevronRight size={16} /></button></div></div><div className="availability-grid internal-availability-grid">{['Mon 21', 'Tue 22', 'Wed 23', 'Thu 24', 'Fri 25'].map((day, index) => <article className="availability-day" key={day}><div><span>{day.split(' ')[0]}</span><b>{day.split(' ')[1]}</b></div>{(index < 3 ? team.slice(index === 1 ? 0 : 1, index === 1 ? 3 : 2) : index === 4 ? [team[2]] : []).map((person) => <span className={`team-availability ${person.tone}`} key={person.name}>{person.initials}<small>{index === 1 ? '9:30 AM' : index === 2 ? '10:00 AM' : '2:00 PM'}</small></span>)}{index > 2 && <span className="availability-empty">No shared times</span>}</article>)}</div><div className="availability-legend"><span><i /> Available</span><span><i /> Interview scheduled</span><small>Choose a time when required skills are covered.</small></div></section>}
      <footer className="role-footer"><span>DOXA <i>·</i> INTERNAL EVALUATOR</span><span>Every interview panel should cover the role criteria.</span></footer></div>
    </main>
    {toast && <div className="role-toast" role="status"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
    {selected && <div className="role-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><section className="role-modal slot-coordinator-modal" role="dialog" aria-modal="true" aria-labelledby="coordinator-title"><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button><span className="modal-eyebrow"><CalendarClock size={15} /> INTERVIEW OPTIONS · {selected.id}</span><h2 id="coordinator-title">Offer time options</h2><p className="modal-intro">{selected.candidate} · {selected.role} · {selected.evaluators.join(' and ')}</p><div className="coverage-callout"><ShieldCheck size={15} /><span>Coverage confirmed: {selected.criteria.join(' · ')}</span></div><p className="slot-instruction">Choose two or three options for the candidate.</p><div className="coordinator-slot-list">{timeSlots.map((slot) => <button key={slot.id} className={`coordinator-slot ${chosenSlots.includes(slot.id) ? 'selected' : ''}`} onClick={() => setChosenSlots((values) => values.includes(slot.id) ? values.filter((value) => value !== slot.id) : values.length < 3 ? [...values, slot.id] : values)}><span className="coordinator-slot-check">{chosenSlots.includes(slot.id) && <Check size={12} />}</span><span><b>{slot.day}</b><small>{slot.time}</small></span><i>{slot.evaluator} available</i></button>)}</div><div className="coordinator-submit"><span>{chosenSlots.length} selected · minimum 2</span><button className="modal-approve" disabled={chosenSlots.length < 2} onClick={proposeSlots}><Send size={14} /> Prepare proposal</button></div></section></div>}
  </div></PageTransition>;
}

export default InternalEvaluatorPage;





