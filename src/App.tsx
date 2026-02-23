// App.tsx
// PathwayAI — personal degree planning tool
// Built by Deepya Yarlagadda

import { useState, useRef, useEffect } from "react";
import { useRoadmap } from "./hooks/useRoadmap";
import { useChat } from "./hooks/useChat";
import type { Alert, Semester, Course, AlternativePath } from "./types";

// ─── Tiny helpers ──────────────────────────────────────────────────────────

function pct(done: number, total: number) {
  return Math.min(Math.round((done / total) * 100), 100);
}

function timeAgo(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ─── Sub-components ────────────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="spinner" />
      <p>Loading your degree plan…</p>
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="error-screen">
      <span className="error-icon">⚠</span>
      <p>{message}</p>
      <button onClick={onRetry}>Try again</button>
    </div>
  );
}

function AlertBanner({
  alert,
  onDismiss,
}: {
  alert: Alert;
  onDismiss: (id: string) => void;
}) {
  const isCritical = alert.severity === "critical";
  return (
    <div className={`alert-banner alert-${alert.severity}`}>
      <div className="alert-icon">{isCritical ? "🚨" : "⚠️"}</div>
      <div className="alert-body">
        <p className="alert-title">{alert.title}</p>
        <p className="alert-desc">{alert.description}</p>
        {alert.deadline && (
          <p className="alert-deadline">Deadline: {alert.deadline}</p>
        )}
      </div>
      <div className="alert-actions">
        <button className="alert-primary-btn">{alert.actionLabel}</button>
        <button
          className="alert-dismiss"
          onClick={() => onDismiss(alert.id)}
          title="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function CourseRow({ course }: { course: Course }) {
  const dotClass = {
    completed: "dot-green",
    in_progress: "dot-teal",
    planned: "dot-muted",
    alert: "dot-red",
    recommended: "dot-teal",
  }[course.status];

  return (
    <div className={`course-row course-${course.status}`}>
      <span className={`course-dot ${dotClass}`} />
      <span className="course-code">{course.code}</span>
      <span className="course-name">{course.name}</span>
      <div className="course-meta">
        {course.grade && <span className="course-grade">{course.grade}</span>}
        {course.status === "alert" && (
          <span className="course-alert-tag">Register</span>
        )}
        <span className="course-credits">{course.credits}cr</span>
      </div>
    </div>
  );
}

function SemesterCard({ semester }: { semester: Semester }) {
  const [open, setOpen] = useState(
    semester.status === "current" || semester.status === "alert"
  );

  const statusLabel: Record<typeof semester.status, string> = {
    completed: "✓",
    current: "Now",
    alert: "⚠",
    planned: "",
  };

  const statusClass = `semester-card semester-${semester.status}`;

  return (
    <div className={statusClass}>
      <button className="semester-header" onClick={() => setOpen((o) => !o)}>
        <div>
          <span className="semester-term">
            {semester.term} {semester.year}
          </span>
          {statusLabel[semester.status] && (
            <span className="semester-badge">{statusLabel[semester.status]}</span>
          )}
        </div>
        <div className="semester-right">
          {!open && semester.gpa && (
            <span className="semester-gpa-preview">GPA {semester.gpa}</span>
          )}
          <span className="semester-chevron">{open ? "▴" : "▾"}</span>
        </div>
      </button>

      {open && (
        <div className="semester-body">
          {semester.courses.map((c) => (
            <CourseRow key={c.id} course={c} />
          ))}
          <div className="semester-footer">
            <span>{semester.totalCredits} credits</span>
            {semester.gpa && (
              <span className="semester-gpa">GPA {semester.gpa}</span>
            )}
            {semester.status === "current" && (
              <span className="semester-in-progress">● In progress</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function RequirementRow({
  label,
  done,
  total,
}: {
  label: string;
  done: number;
  total: number;
}) {
  const p = pct(done, total);
  return (
    <div className="req-row">
      <div className="req-label-row">
        <span className="req-label">{label}</span>
        <span className={`req-count ${p === 100 ? "req-done" : ""}`}>
          {done}/{total} cr
        </span>
      </div>
      <div className="req-bar-bg">
        <div
          className={`req-bar-fill ${p === 100 ? "req-bar-complete" : ""}`}
          style={{ width: `${p}%` }}
        />
      </div>
    </div>
  );
}

function PathCard({
  path,
  active,
  onClick,
}: {
  path: AlternativePath;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`path-card ${active ? "path-card-active" : ""}`}
      onClick={onClick}
    >
      <div className="path-header">
        <span className="path-tag">{path.tag}</span>
        <span className="path-label">{path.label}</span>
        {active && <span className="path-selected-dot" />}
      </div>
      <p className="path-desc">{path.description}</p>
      <p className="path-grad">
        🎓 {path.graduationDate} · {path.semestersRemaining} semesters
      </p>
      {active && (
        <div className="path-details">
          <div className="path-list">
            <p className="path-list-label">Upsides</p>
            {path.upsides.map((u) => (
              <p key={u} className="path-upside">
                ✓ {u}
              </p>
            ))}
          </div>
          <div className="path-list">
            <p className="path-list-label">Trade-offs</p>
            {path.tradeoffs.map((t) => (
              <p key={t} className="path-tradeoff">
                · {t}
              </p>
            ))}
          </div>
        </div>
      )}
    </button>
  );
}

// Very lightweight markdown — bold only, newlines to <br>
function ChatBubble({ text }: { text: string }) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
  return (
    <div className="chat-text" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────

type Tab = "roadmap" | "requirements" | "paths" | "chat";

export default function App() {
  const { plan, loading, error, alerts, activePath, setActivePath, dismissAlert, refresh } =
    useRoadmap();
  const { messages, isTyping, sendMessage } = useChat({
    plan: plan!,
    // apiKey: import.meta.env.VITE_OPENAI_API_KEY, // uncomment when using real API
  });

  const [tab, setTab] = useState<Tab>("roadmap");
  const [chatInput, setChatInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const messagesEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSend = async () => {
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");
    await sendMessage(text);
  };

  const handleQuickChat = (prompt: string) => {
    setTab("chat");
    setTimeout(() => sendMessage(prompt), 100);
  };

  if (loading) return <LoadingScreen />;
  if (error || !plan) return <ErrorScreen message={error ?? "Unknown error"} onRetry={refresh} />;

  const { student } = plan;
  const creditPct = pct(student.creditsCompleted, student.creditsRequired);

  const tabs: { id: Tab; label: string }[] = [
    { id: "roadmap", label: "Roadmap" },
    { id: "requirements", label: "Requirements" },
    { id: "paths", label: "Paths" },
    { id: "chat", label: "Chat" },
  ];

  return (
    <div className="app">
      {/* ── Topbar ── */}
      <header className="topbar">
        <div className="logo">
          <span className="logo-dot" />
          PathwayAI
        </div>
        <nav className="tab-nav">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={`tab-btn ${tab === t.id ? "tab-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.id === "chat" && messages.length > 1 && (
                <span className="tab-dot" />
              )}
            </button>
          ))}
        </nav>
        <div className="user-chip">
          <div className="user-avatar">
            {student.firstName[0]}
            {student.lastName[0]}
          </div>
          <div>
            <p className="user-name">
              {student.firstName} {student.lastName}
            </p>
            <p className="user-sub">
              {student.major} · {student.standing}
            </p>
          </div>
        </div>
      </header>

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-section-label">Overview</div>

        <div className="stat-grid">
          <div className="stat-card">
            <p className="stat-num teal">{plan.semestersRemaining}</p>
            <p className="stat-label">Semesters left</p>
          </div>
          <div className="stat-card">
            <p className="stat-num">
              {student.creditsRequired - student.creditsCompleted}
            </p>
            <p className="stat-label">Credits left</p>
          </div>
          <div className="stat-card">
            <p className="stat-num teal">{student.gpa.toFixed(2)}</p>
            <p className="stat-label">Cumulative GPA</p>
          </div>
          <div className="stat-card">
            <p className="stat-num">{plan.graduationDate}</p>
            <p className="stat-label">Expected grad</p>
          </div>
        </div>

        <div className="credit-block">
          <div className="credit-label-row">
            <span>Credits completed</span>
            <span>
              {student.creditsCompleted}/{student.creditsRequired}
            </span>
          </div>
          <div className="progress-bg">
            <div className="progress-fill" style={{ width: `${creditPct}%` }} />
          </div>
          <p className="credit-sub">{creditPct}% of degree complete</p>
        </div>

        {alerts.length > 0 && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: 16 }}>
              Action needed
            </div>
            {alerts.map((a) => (
              <button
                key={a.id}
                className={`sidebar-alert sidebar-alert-${a.severity}`}
                onClick={() => handleQuickChat(a.title)}
              >
                <p className="sidebar-alert-title">{a.title}</p>
                {a.deadline && (
                  <p className="sidebar-alert-deadline">Due {a.deadline}</p>
                )}
                <p className="sidebar-alert-cta">{a.actionLabel} →</p>
              </button>
            ))}
          </>
        )}

        <div className="sidebar-section-label" style={{ marginTop: 16 }}>
          Ask PathwayAI
        </div>
        {[
          "How do I graduate faster?",
          "What are my urgent alerts?",
          "Where does my GPA stand?",
          "Explain my financial aid options",
        ].map((q) => (
          <button
            key={q}
            className="quick-prompt"
            onClick={() => handleQuickChat(q)}
          >
            {q}
          </button>
        ))}
      </aside>

      {/* ── Main ── */}
      <main className="main">
        {/* ROADMAP */}
        {tab === "roadmap" && (
          <div className="tab-content">
            <div className="hero-block">
              <p className="hero-eyebrow">Hi, {student.firstName} 👋</p>
              <h1 className="hero-heading">
                You're{" "}
                <span className="teal">
                  {plan.semestersRemaining} semesters
                </span>{" "}
                from graduation
              </h1>
              <p className="hero-sub">
                Your degree plan is up to date. {student.creditsCompleted} of{" "}
                {student.creditsRequired} credits completed, GPA{" "}
                {student.gpa.toFixed(2)}.
              </p>
            </div>

            {alerts.length > 0 && (
              <div className="alerts-stack">
                {alerts.map((a) => (
                  <AlertBanner key={a.id} alert={a} onDismiss={dismissAlert} />
                ))}
              </div>
            )}

            <div className="section-header">
              <h2>Semester roadmap</h2>
              <span className="section-tag">AI-generated · updated today</span>
            </div>

            <div className="semester-grid">
              {plan.semesters.map((sem) => (
                <SemesterCard key={sem.id} semester={sem} />
              ))}

              {/* Graduation tile */}
              <div className="semester-card graduation-tile">
                <div className="grad-emoji">🎓</div>
                <p className="grad-date">{plan.graduationDate}</p>
                <p className="grad-degree">B.S. Computer Science</p>
                <p className="grad-school">{student.institution}</p>
              </div>
            </div>
          </div>
        )}

        {/* REQUIREMENTS */}
        {tab === "requirements" && (
          <div className="tab-content">
            <h1>Degree requirements</h1>
            <p className="page-sub">
              {student.major} · {student.institution} · {creditPct}% complete
            </p>

            <div className="req-card">
              {plan.requirements.map((r) => (
                <RequirementRow
                  key={r.id}
                  label={r.category}
                  done={r.creditsCompleted}
                  total={r.creditsRequired}
                />
              ))}
              <div className="req-total">
                <span>Total</span>
                <span>
                  {student.creditsCompleted} / {student.creditsRequired} cr
                </span>
              </div>
            </div>

            <div className="info-card">
              <p>
                <strong>AI insight:</strong> Your CS Core and Mathematics
                requirements are the critical path to graduation. Prioritize
                CS&nbsp;4800 (Capstone&nbsp;I) and MATH&nbsp;4050 in Spring —
                both have limited seats and feed directly into your final
                semester.
              </p>
            </div>
          </div>
        )}

        {/* PATHS */}
        {tab === "paths" && (
          <div className="tab-content">
            <h1>Graduation paths</h1>
            <p className="page-sub">
              Three realistic options based on your current standing. Click one
              to compare.
            </p>

            <div className="paths-grid">
              {plan.alternativePaths.map((path) => (
                <PathCard
                  key={path.id}
                  path={path}
                  active={activePath?.id === path.id}
                  onClick={() => setActivePath(path)}
                />
              ))}
            </div>

            {activePath && (
              <div className="info-card" style={{ marginTop: 24 }}>
                <p>
                  <strong>To activate {activePath.label}:</strong>{" "}
                  {activePath.id === "path-fast" &&
                    "Register for one summer course and request an 18-credit overload approval from Dr. Nguyen. Summer registration opens March 15."}
                  {activePath.id === "path-balanced" &&
                    "You're already on this path. Register for Spring '25 courses before December 1st and you're set."}
                  {activePath.id === "path-light" &&
                    "Reduce your Spring '25 load to 12 credits and add one summer course. Talk to Dr. Nguyen about updating your official plan."}
                </p>
              </div>
            )}
          </div>
        )}

        {/* CHAT */}
        {tab === "chat" && (
          <div className="chat-view">
            <div className="chat-messages">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`message message-${m.role}`}
                >
                  <div className="message-bubble">
                    <ChatBubble text={m.content} />
                  </div>
                  <p className="message-time">{timeAgo(m.timestamp)}</p>
                </div>
              ))}
              {isTyping && (
                <div className="message message-assistant">
                  <div className="message-bubble typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}
              <div ref={messagesEnd} />
            </div>

            <div className="chat-chips">
              {[
                "Graduate faster?",
                "My urgent alerts",
                "GPA breakdown",
                "Financial aid",
                "Capstone advice",
              ].map((chip) => (
                <button
                  key={chip}
                  className="chip"
                  onClick={() => sendMessage(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="chat-input-row">
              <input
                className="chat-input"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask anything about your degree…"
              />
              <button
                className="send-btn"
                onClick={handleSend}
                disabled={!chatInput.trim() || isTyping}
              >
                ↑
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
