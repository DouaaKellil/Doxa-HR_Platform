import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from "lucide-react";
import PageTransition from "../../components/common/PageTransition";
import NotificationCenter from "../../components/common/NotificationCenter";
import AnimatedSidebarButton from "../../components/common/AnimatedSidebarButton";
import "../hr/RolePages.css";

const startingInterviews = [
  {
    id: "ENT-042",
    candidate: "Sarah Amrani",
    role: "Senior Data Analyst",
    kind: "Technical interview",
    date: "2026-12-22",
    time: "9:30 AM",
    duration: "60 min",
    status: "Upcoming",
    criteria: ["Data analysis", "SQL & data modeling", "Communication"],
    tone: "violet",
  },
  {
    id: "ENT-039",
    candidate: "Yacine Khellaf",
    role: "Customer Experience Manager",
    kind: "Scenario exercise",
    date: "2026-12-23",
    time: "2:00 PM",
    duration: "45 min",
    status: "Upcoming",
    criteria: ["Problem solving", "Customer focus"],
    tone: "blue",
  },
  {
    id: "ENT-033",
    candidate: "Meriem Benali",
    role: "Senior Data Analyst",
    kind: "Technical interview",
    date: "2026-12-18",
    time: "10:30 AM",
    duration: "60 min",
    status: "Evaluation to complete",
    criteria: ["Data analysis", "SQL & data modeling", "Communication"],
    tone: "amber",
  },
];
const descriptions = {
  "Data analysis": "Turns complex information into clear findings.",
  "SQL & data modeling": "Uses sound queries, joins, and data structures.",
  Communication: "Explains reasoning clearly and adapts to the audience.",
  "Problem solving": "Breaks down problems and identifies practical actions.",
  "Customer focus": "Understands needs, prioritizes impact, and shows empathy.",
};

function ExternalEvaluatorPage() {
  const [interviews, setInterviews] = useState(startingInterviews);
  const [section, setSection] = useState("Overview");
  const [selected, setSelected] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [availability, setAvailability] = useState([
    { id: "a1", day: "Mon", date: "21", time: "9:00 AM – 5:00 PM" },
    { id: "a2", day: "Tue", date: "22", time: "9:00 AM – 5:00 PM" },
    { id: "a3", day: "Wed", date: "23", time: "9:00 AM – 1:00 PM" },
  ]);
  const [newSlot, setNewSlot] = useState({
    day: "",
    start: "09:00",
    end: "17:00",
  });
  const [scores, setScores] = useState({});
  const [notes, setNotes] = useState({});
  const [recommendation, setRecommendation] = useState("");
  const [overall, setOverall] = useState("");
  const [toast, setToast] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const showToast = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  };
  const due = interviews.filter(
    (item) => item.status === "Evaluation to complete",
  );
  const upcoming = interviews.filter((item) => item.status === "Upcoming");
  const canSubmit = Boolean(
    selected &&
    selected.criteria.every(
      (criterion) => scores[criterion] && notes[criterion]?.trim(),
    ) &&
    recommendation &&
    overall.trim(),
  );
  const weekLabel =
    weekOffset === 0
      ? "Dec 21 – 27, 2026"
      : weekOffset > 0
        ? "Dec 28, 2026 – Jan 3, 2027"
        : "Dec 14 – 20, 2026";
  const calendarDays = useMemo(
    () => ["Mon 21", "Tue 22", "Wed 23", "Thu 24", "Fri 25"],
    [],
  );
  const openEvaluation = (interview) => {
    setSelected(interview);
    setScores({});
    setNotes({});
    setRecommendation("");
    setOverall("");
  };
  const submitEvaluation = () => {
    if (!canSubmit) return;
    const score =
      Math.round(
        (selected.criteria.reduce(
          (sum, criterion) => sum + Number(scores[criterion]),
          0,
        ) /
          selected.criteria.length) *
          10,
      ) / 10;
    setInterviews((rows) =>
      rows.map((row) =>
        row.id === selected.id
          ? { ...row, status: "Evaluation submitted", score }
          : row,
      ),
    );
    setSelected(null);
    setScores({});
    setNotes({});
    setRecommendation("");
    setOverall("");
    showToast("Evaluation submitted and saved.");
  };
  const addAvailability = (event) => {
    event.preventDefault();
    if (!newSlot.day || newSlot.end <= newSlot.start) {
      showToast("Choose an end time after the start time.");
      return;
    }
    const chosen = new Date(`${newSlot.day}T12:00:00`);
    const day = chosen.toLocaleDateString("en-US", { weekday: "short" });
    const date = newSlot.day.slice(-2);
    const format = (value) => {
      const [hour, minute] = value.split(":").map(Number);
      const suffix = hour >= 12 ? "PM" : "AM";
      return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
    };
    setAvailability((rows) => [
      ...rows,
      {
        id: `${Date.now()}`,
        day,
        date,
        time: `${format(newSlot.start)} – ${format(newSlot.end)}`,
      },
    ]);
    setAvailabilityOpen(false);
    setNewSlot({ day: "", start: "09:00", end: "17:00" });
    showToast("Availability added.");
  };
  const nav = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "My interviews", icon: Users, badge: upcoming.length },
    { label: "Availability", icon: CalendarDays },
  ];

  return (
    <PageTransition>
      <div className="role-shell evaluator-shell">
        {mobileNav && (
          <button
            className="role-backdrop"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          />
        )}
        <aside className={`role-sidebar ${mobileNav ? "open" : ""}`}>
          <div className="role-brand">
            <span className="role-brand-mark">D</span>
            <span>doxa</span>
          </div>
          <div className="role-sidebar-label">EVALUATOR WORKSPACE</div>
          <div className="role-role-tag">
            <span className="role-avatar evaluator-avatar">MK</span>
            <span>
              <b>Mehdi Kaci</b>
              <small>External evaluator</small>
            </span>
          </div>
          <div className="role-nav-label">YOUR ACTIVITY</div>
          <nav className="role-nav">
            {nav.map((item) => <AnimatedSidebarButton key={item.label} {...item} active={section === item.label} onClick={() => { setSection(item.label); setMobileNav(false); }} layoutId="external-evaluator-nav" />)}
          </nav>
          <div className="role-sidebar-bottom">
            <span className="sidebar-footer-avatar role-avatar evaluator-avatar">
              MK
            </span>
            <span className="sidebar-profile-copy">
              <b>Mehdi Kaci</b>
              <small>External evaluator</small>
            </span>
            <button
              className="role-logout"
              aria-label="Log out"
              title="Log out"
              onClick={() => {
                localStorage.removeItem("doxa_token");
                sessionStorage.removeItem("doxa_token");
                window.location.assign("/login");
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </aside>
        <main className="role-main">
          <header className="role-topbar">
            <button
              className="role-mobile-toggle"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="role-topbar-wordmark">DOXA</span>
            <div className="role-breadcrumb">{section}</div>
            <div className="role-header-tools"><NotificationCenter inline /><span className="role-topbar-role">External evaluator</span></div>
          </header>
          <div className="role-content">
            <div className="role-page-heading">
              <div>
                <div className="role-overline">YOUR EVALUATOR WORKSPACE</div>
                <h1>
                  {section === "Overview" ? "Hello, Mehdi" : section}
                  <span className="heading-period">.</span>
                </h1>
                <p>
                  Prepare thoughtfully, evaluate fairly, and keep every decision
                  evidence-based.
                </p>
              </div>
              <button
                className="role-primary-btn"
                onClick={() => {
                  setSection("Availability");
                  setAvailabilityOpen(true);
                }}
              >
                <Plus size={16} /> Add availability
              </button>
            </div>
            <section className="role-stat-grid evaluator-stats">
              <article className="role-stat-card">
                <span className="stat-icon violet">
                  <CalendarDays size={17} />
                </span>
                <span className="stat-trend neutral">This week</span>
                <b>{upcoming.length}</b>
                <small>Upcoming interviews</small>
                <span className="stat-line violet-line" />
              </article>
              <article className="role-stat-card">
                <span className="stat-icon amber">
                  <FileText size={17} />
                </span>
                <span className="stat-trend warning">Needs your input</span>
                <b>{due.length}</b>
                <small>Evaluations to complete</small>
                <span className="stat-line amber-line" />
              </article>
              <article className="role-stat-card">
                <span className="stat-icon blue">
                  <Clock3 size={17} />
                </span>
                <span className="stat-trend neutral">Next interview</span>
                <b className="stat-time">
                  {upcoming[0]?.time || "No interview booked"}
                </b>
                <small>
                  {upcoming[0]?.candidate || "Your schedule is clear"}
                </small>
                <span className="stat-line blue-line" />
              </article>
              <article className="role-stat-card">
                <span className="stat-icon green">
                  <CheckCircle2 size={17} />
                </span>
                <span className="stat-trend neutral">Completed</span>
                <b>
                  {
                    interviews.filter(
                      (item) => item.status === "Evaluation submitted",
                    ).length
                  }
                </b>
                <small>Evaluations submitted</small>
                <span className="stat-line green-line" />
              </article>
            </section>
            {section !== "Availability" && (
              <>
                <section className="role-section">
                  <div className="role-section-heading">
                    <div>
                      <div className="role-section-title">
                        <h2>Evaluations to complete</h2>
                        {due.length > 0 && (
                          <span className="role-count amber-count">
                            {due.length}
                          </span>
                        )}
                      </div>
                      <p>
                        Submit complete feedback so the hiring team can move
                        forward.
                      </p>
                    </div>
                  </div>
                  {due.map((item) => (
                    <article className="evaluation-due-card" key={item.id}>
                      <span className="due-icon">
                        <FileText size={18} />
                      </span>
                      <div>
                        <span className="due-label">FEEDBACK REQUIRED</span>
                        <b>{item.candidate}</b>
                        <small>
                          {item.role} · Interview on Dec 18 ·{" "}
                          {item.criteria.length} criteria
                        </small>
                      </div>
                      <button
                        className="role-primary-btn compact"
                        onClick={() => openEvaluation(item)}
                      >
                        Complete evaluation <ArrowRight size={15} />
                      </button>
                    </article>
                  ))}
                  {due.length === 0 && (
                    <div className="all-clear">
                      <CheckCircle2 size={19} /> All your evaluations are up to
                      date.
                    </div>
                  )}
                </section>
                <section className="role-section">
                  <div className="role-section-heading">
                    <div>
                      <div className="role-section-title">
                        <h2>
                          {section === "My interviews"
                            ? "All interviews"
                            : "Upcoming interviews"}
                        </h2>
                        <span className="role-live">
                          <i /> UPCOMING
                        </span>
                      </div>
                      <p>
                        Review the role and criteria before you meet each
                        candidate.
                      </p>
                    </div>
                    {section !== "My interviews" && (
                      <button
                        className="role-link-btn"
                        onClick={() => setSection("My interviews")}
                      >
                        View all interviews <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                  <div className="interview-list">
                    {(section === "My interviews" ? interviews : upcoming).map(
                      (item) => (
                        <article key={item.id} className="interview-row">
                          <div className={`interview-date ${item.tone}`}>
                            <span>
                              {new Date(
                                `${item.date}T12:00:00`,
                              ).toLocaleDateString("en-US", {
                                weekday: "short",
                              })}
                            </span>
                            <b>{item.date.slice(-2)}</b>
                          </div>
                          <div className="interview-details">
                            <div className="interview-name-row">
                              <b>{item.candidate}</b>
                              <span className="interview-type">
                                {item.kind}
                              </span>
                            </div>
                            <p>{item.role}</p>
                            <small>
                              <Clock3 size={12} /> {item.time} ·{" "}
                              {item.duration} · Video call
                            </small>
                          </div>
                          <div className="criteria-summary">
                            <span>YOUR CRITERIA</span>
                            <div>
                              {item.criteria.slice(0, 2).map((criterion) => (
                                <i key={criterion}>{criterion}</i>
                              ))}
                              {item.criteria.length > 2 && (
                                <i>+{item.criteria.length - 2}</i>
                              )}
                            </div>
                          </div>
                          {item.status === "Evaluation to complete" ? (
                            <button
                              className="interview-open"
                              onClick={() => openEvaluation(item)}
                            >
                              Evaluate <ArrowRight size={14} />
                            </button>
                          ) : item.status === "Evaluation submitted" ? (
                            <span className="type-pill pill-green">
                              Score {item.score}/5
                            </span>
                          ) : (
                            <button
                              className="interview-open"
                              onClick={() => openEvaluation(item)}
                            >
                              Prepare <ArrowRight size={14} />
                            </button>
                          )}
                        </article>
                      ),
                    )}
                  </div>
                </section>
              </>
            )}
            {section === "Availability" && (
              <section className="role-section">
                <div className="role-section-heading">
                  <div>
                    <div className="role-section-title">
                      <h2>Your availability</h2>
                      <span className="role-live">
                        <i /> SHARED WITH COORDINATION
                      </span>
                    </div>
                    <p>
                      Keep your calendar current so interview coordination can
                      find a good time.
                    </p>
                  </div>
                  <div className="calendar-controls">
                    <button
                      onClick={() => setWeekOffset((value) => value - 1)}
                      aria-label="Previous week"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <b>{weekLabel}</b>
                    <button
                      onClick={() => setWeekOffset((value) => value + 1)}
                      aria-label="Next week"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
                <div className="availability-grid">
                  {calendarDays.map((label) => {
                    const [day, date] = label.split(" ");
                    const matching = availability.filter(
                      (slot) => slot.date === date,
                    );
                    return (
                      <article key={label} className="availability-day">
                        <div>
                          <span>{day}</span>
                          <b>{date}</b>
                        </div>
                        {matching.length ? (
                          matching.map((slot) => (
                            <span key={slot.id} className="availability-block">
                              {slot.time}
                              <button
                                onClick={() =>
                                  setAvailability((rows) =>
                                    rows.filter((row) => row.id !== slot.id),
                                  )
                                }
                                aria-label={`Remove ${slot.time}`}
                              >
                                <X size={12} />
                              </button>
                            </span>
                          ))
                        ) : (
                          <span className="availability-empty">
                            No availability
                          </span>
                        )}
                      </article>
                    );
                  })}
                </div>
                <div className="availability-legend">
                  <span>
                    <i /> Available
                  </span>
                  <span>
                    <i /> Interview scheduled
                  </span>
                  <small>Confirmed interviews are shown separately.</small>
                </div>
                <button
                  className="role-primary-btn"
                  onClick={() => setAvailabilityOpen(true)}
                >
                  <Plus size={15} /> Add a time slot
                </button>
              </section>
            )}
            <footer className="role-footer">
              <span>
                DOXA <i>·</i> EXTERNAL EVALUATOR
              </span>
              <span>
                Clear evidence helps every candidate receive a fair review.
              </span>
            </footer>
          </div>
        </main>
        {toast && (
          <div className="role-toast" role="status">
            <CheckCircle2 size={17} />
            {toast}
            <button onClick={() => setToast("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
        {availabilityOpen && (
          <div
            className="role-modal-backdrop"
            onMouseDown={(event) =>
              event.target === event.currentTarget && setAvailabilityOpen(false)
            }
          >
            <section
              className="role-modal small-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="availability-title"
            >
              <button
                className="modal-close"
                onClick={() => setAvailabilityOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <span className="modal-eyebrow">
                <CalendarDays size={15} /> YOUR CALENDAR
              </span>
              <h2 id="availability-title">Add availability</h2>
              <p className="modal-intro">
                The coordinator can offer interviews during this time.
              </p>
              <form onSubmit={addAvailability} className="availability-form">
                <label>
                  Day
                  <input
                    type="date"
                    required
                    value={newSlot.day}
                    onChange={(event) =>
                      setNewSlot({ ...newSlot, day: event.target.value })
                    }
                  />
                </label>
                <div className="time-form-row">
                  <label>
                    From
                    <input
                      type="time"
                      required
                      value={newSlot.start}
                      onChange={(event) =>
                        setNewSlot({ ...newSlot, start: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    To
                    <input
                      type="time"
                      required
                      value={newSlot.end}
                      onChange={(event) =>
                        setNewSlot({ ...newSlot, end: event.target.value })
                      }
                    />
                  </label>
                </div>
                <button className="modal-approve" type="submit">
                  <Check size={16} /> Save availability
                </button>
              </form>
            </section>
          </div>
        )}
        {selected && (
          <div
            className="role-modal-backdrop"
            onMouseDown={(event) =>
              event.target === event.currentTarget && setSelected(null)
            }
          >
            <section
              className="role-modal evaluation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="evaluation-title"
            >
              <button
                className="modal-close"
                onClick={() => setSelected(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <span className="modal-eyebrow">
                <FileText size={15} /> EVALUATION RUBRIC · {selected.id}
              </span>
              <h2 id="evaluation-title">{selected.candidate}</h2>
              <p className="modal-intro">
                {selected.role} · {selected.kind} · Job profile v2 / Rubric v1
              </p>
              <div className="evaluation-criteria">
                {selected.criteria.map((criterion, index) => (
                  <article className="criterion-card" key={criterion}>
                    <div className="criterion-head">
                      <div>
                        <span>
                          CRITERION {String(index + 1).padStart(2, "0")}
                        </span>
                        <b>{criterion}</b>
                        <small>{descriptions[criterion]}</small>
                      </div>
                      <div
                        className="rating-choices"
                        role="radiogroup"
                        aria-label={`Score for ${criterion}`}
                      >
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            className={
                              Number(scores[criterion]) === rating
                                ? "selected"
                                : ""
                            }
                            onClick={() =>
                              setScores((values) => ({
                                ...values,
                                [criterion]: rating,
                              }))
                            }
                            aria-label={`${rating} out of 5`}
                          >
                            {rating}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="criterion-note">
                      Evidence from the interview
                      <textarea
                        value={notes[criterion] || ""}
                        onChange={(event) =>
                          setNotes((values) => ({
                            ...values,
                            [criterion]: event.target.value,
                          }))
                        }
                        placeholder="Describe a specific response or example you observed..."
                      />
                    </label>
                  </article>
                ))}
              </div>
              <label className="overall-label">
                Overall assessment
                <textarea
                  value={overall}
                  onChange={(event) => setOverall(event.target.value)}
                  placeholder="Summarize the evidence and its relevance to the role..."
                />
              </label>
              <fieldset className="recommendation-field">
                <legend>Your recommendation</legend>
                {[
                  ["Recommend", "Recommend"],
                  ["Undecided", "Undecided"],
                  ["Do not recommend", "Do not recommend"],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className={recommendation === value ? "chosen" : ""}
                  >
                    <input
                      type="radio"
                      name="recommendation"
                      value={value}
                      checked={recommendation === value}
                      onChange={(event) =>
                        setRecommendation(event.target.value)
                      }
                    />
                    <span />
                    {label}
                  </label>
                ))}
              </fieldset>
              <div className="evaluation-submit-row">
                <span>
                  {!canSubmit && "Add a score and evidence for each criterion."}
                </span>
                <button
                  disabled={!canSubmit}
                  className="modal-approve"
                  onClick={submitEvaluation}
                >
                  <Check size={16} /> Submit evaluation
                </button>
              </div>
              <button
                className="absence-button"
                onClick={() => {
                  setInterviews((rows) =>
                    rows.map((row) =>
                      row.id === selected.id
                        ? { ...row, status: "Candidate absent" }
                        : row,
                    ),
                  );
                  setSelected(null);
                  showToast("Candidate absence reported to the coordinator.");
                }}
              >
                Report candidate absence
              </button>
            </section>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

export default ExternalEvaluatorPage;


