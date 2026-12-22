import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  FileText,
  RefreshCcw,
  X,
} from "lucide-react";
import "./NotificationCenter.css";

const initialNotifications = [
  {
    id: "n-1",
    title: "New request to review",
    detail: "Senior Data Analyst · Nassim Bensaïd",
    time: "18 min ago",
    icon: FileText,
    tone: "violet",
    unread: true,
  },
  {
    id: "n-2",
    title: "Interview needs rescheduling",
    detail: "Meriem Benali · evaluator withdrawal",
    time: "1 hr ago",
    icon: RefreshCcw,
    tone: "amber",
    unread: true,
  },
  {
    id: "n-3",
    title: "Final decision pending",
    detail: "Support engineer · HR approval required",
    time: "Yesterday",
    icon: Clock3,
    tone: "blue",
    unread: false,
  },
];

function NotificationCenter({ inline = false }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const rootRef = useRef(null);
  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target))
        setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function markRead(id) {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, unread: false } : item,
      ),
    );
  }

  return (
    <div
      className={`notification-center ${inline ? "is-inline" : ""}`}
      ref={rootRef}
    >
      <button
        className="notification-trigger"
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread${unreadCount > 1 ? "s" : ""}` : ""}`}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unreadCount > 0 && <span>{unreadCount}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.section
            className="notification-drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.16 }}
            aria-label="Notifications"
          >
            <header>
              <div>
                <h2>Notifications</h2>
                <small>
                  {unreadCount
                    ? `${unreadCount} unread${unreadCount > 1 ? "s" : ""}`
                    : "You’re all caught up"}
                </small>
              </div>
              <div className="notification-header-actions">
                {notifications.length > 0 && (
                  <button
                    onClick={() => setNotifications([])}
                    aria-label="Clear all"
                    title="Clear all"
                  >
                    <CheckCheck size={15} />
                  </button>
                )}
                <button onClick={() => setOpen(false)} aria-label="Close">
                  <X size={15} />
                </button>
              </div>
            </header>
            {notifications.length ? (
              <div className="notification-list">
                {notifications.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      className={`notification-item ${item.unread ? "unread" : ""}`}
                      key={item.id}
                      onClick={() => markRead(item.id)}
                    >
                      <span className={`notification-item-icon ${item.tone}`}>
                        <Icon size={15} />
                      </span>
                      <span className="notification-item-copy">
                        <b>{item.title}</b>
                        <small>{item.detail}</small>
                        <time>{item.time}</time>
                      </span>
                      {item.unread && (
                        <i
                          className="notification-unread-dot"
                          aria-label="Unread"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="notification-empty">
                <span>
                  <Check size={20} />
                </span>
                <b>No notifications</b>
                <small>
                  You re all caught up. New notifications will appear here.
                </small>
              </div>
            )}
            {notifications.length > 0 && (
              <footer>
                <button
                  onClick={() =>
                    setNotifications((current) =>
                      current.map((item) => ({ ...item, unread: false })),
                    )
                  }
                >
                  Mark all as read
                </button>
              </footer>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

export default NotificationCenter;
