import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  BadgeCheck,
  ClipboardCheck,
  FilePlus2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import PageTransition from "../../components/common/PageTransition";
import NotificationCenter from "../../components/common/NotificationCenter";
import EvaluationRubricView from "./EvaluationRubricView";
import FinalDecisionView from "./FinalDecisionView";
import ManagerDashboard from "./ManagerDashboard";
import NewRequestView from "./NewRequestView";
import RequestTrackingView from "./RequestTrackingView";
import ShortlistReviewView from "./ShortlistReviewView";
import {
  INITIAL_ACTIVITIES,
  INITIAL_REQUESTS,
  INITIAL_RUBRICS,
  INITIAL_SHORTLIST,
  MANAGER_PROFILE,
} from "./managerData";
import "./ManagerPage.css";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "new-request", label: "New request", icon: FilePlus2 },
  { id: "tracking", label: "Request tracking", icon: GitBranch },
  { id: "shortlist", label: "Shortlist review", icon: Users },
  { id: "rubric", label: "Evaluation rubric", icon: ClipboardCheck },
  { id: "final-decision", label: "Final decisions", icon: BadgeCheck },
];

function formatNow() {
  const now = new Date();
  const day = now.getDate();
  const month = now.toLocaleString("en-US", { month: "short" });
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${day} ${month}, ${hh}:${mm}`;
}

function ManagerPage() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [activities, setActivities] = useState(INITIAL_ACTIVITIES);
  const [shortlist, setShortlist] = useState(INITIAL_SHORTLIST);
  const [rubrics, setRubrics] = useState(INITIAL_RUBRICS);
  const [editingRequestId, setEditingRequestId] = useState(null);
  const [selectedTrackingId, setSelectedTrackingId] = useState(
    INITIAL_REQUESTS[0].id,
  );
  const [toast, setToast] = useState("");

  const editingRequest = useMemo(
    () => requests.find((r) => r.id === editingRequestId) || null,
    [requests, editingRequestId],
  );

  const pendingInputCount = useMemo(
    () => requests.filter((r) => r.status === "Info requested").length,
    [requests],
  );

  const showToast = (message) => {
    setToast(message);
  };

  const navigateTo = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    if (tabId !== "new-request") {
      setEditingRequestId(null);
    }
  };

  const handleOpenNewRequest = () => {
    setEditingRequestId(null);
    setActiveTab("new-request");
    setMobileMenuOpen(false);
  };

  const handleCompleteRequest = (requestId) => {
    setEditingRequestId(requestId);
    setActiveTab("new-request");
    setMobileMenuOpen(false);
  };

  const handleInspectRequest = (requestId) => {
    setSelectedTrackingId(requestId);
    setActiveTab("tracking");
    setMobileMenuOpen(false);
  };

  const handleSaveRequest = (formData, mode, existingId) => {
    const nowLabel = formatNow();
    const todayShort = nowLabel.split(",")[0];
    const isoDate = new Date().toISOString().slice(0, 10);

    if (existingId) {
      setRequests((prev) =>
        prev.map((req) => {
          if (req.id !== existingId) return req;
          const isSubmit = mode === "submit";
          const nextStatus = isSubmit ? "In progress" : "Draft";
          const nextStep = isSubmit ? 2 : 1;
          const nextStepLabel = isSubmit ? "2 · Review & launch" : "1 · Need";
          const actionText = isSubmit
            ? req.status === "Info requested"
              ? "Clarifications resubmitted to HR"
              : "Request submitted to HR"
            : "Draft updated";

          return {
            ...req,
            ...formData,
            status: nextStatus,
            currentStep: nextStep,
            currentStepLabel: nextStepLabel,
            submittedDate: isSubmit ? todayShort : req.submittedDate,
            submittedSort: isSubmit ? isoDate : req.submittedSort,
            missingFields: isSubmit ? [] : req.missingFields,
            hrNote: isSubmit ? "" : req.hrNote,
            decisions: [
              ...req.decisions,
              {
                id: `d-${Date.now()}`,
                step: nextStep,
                action: actionText,
                author: `${MANAGER_PROFILE.fullName} (Manager)`,
                date: nowLabel,
                note: isSubmit
                  ? "All required fields completed and forwarded to HR."
                  : "Changes saved as draft.",
              },
            ],
          };
        }),
      );

      if (mode === "submit") {
        setActivities((prev) => [
          {
            id: `act-${Date.now()}`,
            title: `Request resubmitted (${formData.title})`,
            meta: `You · ${nowLabel}`,
            type: "primary",
            requestId: existingId,
          },
          ...prev,
        ]);
        showToast(`"${formData.title}" has been sent to HR for review.`);
      } else {
        showToast(`Draft "${formData.title}" updated.`);
      }
    } else {
      const nextNum = requests.length + 16;
      const newId = `REQ-2026-0${nextNum}`;
      const isSubmit = mode === "submit";
      const newRequest = {
        id: newId,
        ...formData,
        submittedDate: isSubmit ? todayShort : "—",
        submittedSort: isoDate,
        currentStep: isSubmit ? 2 : 1,
        currentStepLabel: isSubmit ? "2 · Review & launch" : "1 · Need",
        status: isSubmit ? "In progress" : "Draft",
        missingFields: [],
        hrNote: "",
        decisions: [
          {
            id: `d-${Date.now()}`,
            step: 1,
            action: isSubmit ? "Request submitted to HR" : "Saved as draft",
            author: `${MANAGER_PROFILE.fullName} (Manager)`,
            date: nowLabel,
            note: formData.justification || "Initial staffing need created.",
          },
        ],
      };

      setRequests((prev) => [newRequest, ...prev]);
      setSelectedTrackingId(newId);
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: isSubmit
            ? `Request submitted (${formData.title})`
            : `Draft created (${formData.title})`,
          meta: `You · ${nowLabel}`,
          type: isSubmit ? "primary" : "neutral",
          requestId: newId,
        },
        ...prev,
      ]);
      showToast(
        isSubmit
          ? `New request "${formData.title}" submitted to HR.`
          : `New request "${formData.title}" saved as draft.`,
      );
    }

    setEditingRequestId(null);
    setActiveTab("dashboard");
  };

  const handleShortlistDecision = (candidateId, decisionLabel, reason) => {
    const nowLabel = formatNow();
    const target = shortlist.find((c) => c.id === candidateId);

    setShortlist((prev) =>
      prev.map((cand) =>
        cand.id === candidateId
          ? {
              ...cand,
              managerDecision: decisionLabel,
              managerReason: reason,
            }
          : cand,
      ),
    );

    if (target) {
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `${target.name}: ${decisionLabel}`,
          meta: `You · ${nowLabel}`,
          type: decisionLabel === "Rejected" ? "warning" : "primary",
          requestId: target.requestId,
        },
        ...prev,
      ]);
      showToast(`Decision recorded for ${target.name}: ${decisionLabel}.`);
    }
  };

  const handleSaveRubric = (requestId, nextCriteria, finalize) => {
    setRubrics((prev) => ({ ...prev, [requestId]: nextCriteria }));
    if (finalize) {
      const req = requests.find((r) => r.id === requestId);
      const nowLabel = formatNow();
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Evaluation rubric saved (${req?.title || requestId})`,
          meta: `You · ${nowLabel}`,
          type: "primary",
          requestId,
        },
        ...prev,
      ]);
      showToast(
        `Evaluation rubric saved for "${req?.title || requestId}" (100% total weight).`,
      );
    }
  };

  const handleFinalDecision = (selectedIds, reason) => {
    setShortlist((prev) =>
      prev.map((candidate) =>
        candidate.stage.toLowerCase().includes("final decision")
          ? {
              ...candidate,
              managerDecision: selectedIds.includes(candidate.id)
                ? "Selected"
                : "Not selected",
              managerReason: reason,
            }
          : candidate,
      ),
    );
    showToast(
      selectedIds.length
        ? "Your final position was submitted to HR."
        : "Your no-hire position was submitted to HR.",
    );
  };

  return (
    <PageTransition>
      <div className="mgr-shell">
        <div className="mgr-mobile-bar">
          <div className="mgr-brand" style={{ marginBottom: 0 }}>
            <div className="mgr-brand-mark">D</div>
            <span className="mgr-brand-name">Doxa </span>
          </div>
          <div className="mgr-mobile-tools">
            <NotificationCenter inline />
            <button
              type="button"
              className="mgr-menu-toggle"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <div
          className={`mgr-backdrop ${mobileMenuOpen ? "is-open" : ""}`}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />

        <header className="mgr-topbar" aria-label="Doxa manager header">
          <span className="mgr-topbar-wordmark">DOXA</span>
          <div className="mgr-topbar-account">
            <NotificationCenter inline />
            <span className="mgr-topbar-role">Manager</span>
            <div className="mgr-topbar-avatar">{MANAGER_PROFILE.initials}</div>
          </div>
        </header>

        <aside
          className={`mgr-sidebar ${mobileMenuOpen ? "is-open" : ""}`}
          aria-label="Manager navigation"
        >
          <div className="mgr-brand">
            <div className="mgr-brand-mark">D</div>
            <span className="mgr-brand-name">Doxa </span>
          </div>

          <div className="mgr-role-label">MANAGER</div>

          <nav className="mgr-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={`mgr-nav-btn ${isActive ? "is-active" : ""}`}
                  whileHover={{}}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  onClick={() =>
                    item.id === "new-request"
                      ? handleOpenNewRequest()
                      : navigateTo(item.id)
                  }
                >
                  <span className="mgr-nav-icon">
                    <Icon size={12} strokeWidth={2.4} />
                  </span>
                  <span>{item.label}</span>
                  {item.id === "dashboard" && pendingInputCount > 0 && (
                    <span
                      className="mgr-sidebar-badge"
                      title="Requests awaiting your input"
                    >
                      {pendingInputCount}
                    </span>
                  )}
                  {isActive && <motion.span className="mgr-nav-underline" layoutId="manager-nav-active" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                </motion.button>
              );
            })}
          </nav>

          <div className="mgr-profile">
            <div className="mgr-avatar">{MANAGER_PROFILE.initials}</div>
            <div>
              <div className="mgr-profile-name">{MANAGER_PROFILE.fullName}</div>
              <div className="mgr-profile-role">{MANAGER_PROFILE.role}</div>
            </div>
            <button
              type="button"
              className="mgr-profile-logout"
              aria-label="Log out"
              title="Log out"
              onClick={() => {
                localStorage.removeItem("doxa_token");
                sessionStorage.removeItem("doxa_token");
                window.location.assign("/login");
              }}
            >
              <LogOut size={14} />
            </button>
          </div>
        </aside>

        <div className="mgr-main">
          {toast && (
            <div className="mgr-toast" role="status">
              <span
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
              >
                <CheckCircle2 size={16} />
                {toast}
              </span>
              <button
                type="button"
                className="mgr-chip-remove"
                onClick={() => setToast("")}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {activeTab === "dashboard" && (
            <ManagerDashboard
              requests={requests}
              activities={activities}
              onNewRequest={handleOpenNewRequest}
              onCompleteRequest={handleCompleteRequest}
              onInspectRequest={handleInspectRequest}
            />
          )}

          {activeTab === "new-request" && (
            <NewRequestView
              editingRequest={editingRequest}
              onSaveRequest={handleSaveRequest}
              onCancel={() => navigateTo("dashboard")}
            />
          )}

          {activeTab === "tracking" && (
            <RequestTrackingView
              requests={requests}
              selectedRequestId={selectedTrackingId}
              onSelectRequest={setSelectedTrackingId}
              onCompleteRequest={handleCompleteRequest}
            />
          )}

          {activeTab === "shortlist" && (
            <ShortlistReviewView
              candidates={shortlist}
              onDecision={handleShortlistDecision}
            />
          )}

          {activeTab === "rubric" && (
            <EvaluationRubricView
              requests={requests}
              rubrics={rubrics}
              onSaveRubric={handleSaveRubric}
            />
          )}

          {activeTab === "final-decision" && (
            <FinalDecisionView
              candidates={shortlist}
              onSubmit={handleFinalDecision}
            />
          )}
        </div>
      </div>
    </PageTransition>
  );
}

export default ManagerPage;


