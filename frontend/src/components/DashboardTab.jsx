import { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Files,
  Stethoscope,
  Pill,
  MessageCircle,
  ChevronRight,
  MapPin,
  Clock3,
} from "lucide-react";
import { api } from "../api";

const tools = [
  ["symptoms", Stethoscope, "Check symptoms", "Describe how you feel"],
  ["reports", Files, "Read a report", "Extract text or review results"],
  ["medicines", Pill, "Look up medicine", "Find an ingredient or interaction"],
  ["chat", MessageCircle, "Ask a question", "Discuss a report or symptom"],
];

export default function DashboardTab({ onNavigate, onView }) {
  const [stats, setStats] = useState();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api("/api/dashboard/stats", { signal: controller.signal })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {
        if (!controller.signal.aborted) setStats(null);
      });
    return () => controller.abort();
  }, [attempt]);
  const recent = stats
    ? [
        ...stats.recent_assessments.map((a) => ({
          ...a,
          itemCategory: "assessment",
        })),
        ...stats.recent_reports.map((r) => ({ ...r, itemCategory: "report" })),
      ]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 5)
    : [];
  return (
    <div className="page overview">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <h1>Health overview</h1>
        <time className="caption">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </time>
      </div>
      <p className="subtitle">
        For learning only. AI results can be wrong, and older records may
        include examples.
      </p>
      <section aria-label="Quick actions" className="shortcuts">
        {tools.map(([tab, Icon, title, sub]) => (
          <button key={tab} onClick={() => onNavigate(tab)}>
            <div className="flex justify-between items-start mb-4">
              <Icon size={22} />
              <ArrowUpRight size={16} />
            </div>
            <strong>{title}</strong>
            <span>{sub}</span>
          </button>
        ))}
      </section>
      <div className="overview-grid">
        <div className="min-w-0 space-y-5">
          <section className="surface p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2>Recent records</h2>
              <button className="action" onClick={() => onNavigate("history")}>
                View history <ArrowRight size={15} />
              </button>
            </div>
            {stats === undefined ? (
              <p role="status" className="caption py-6">
                Loading records…
              </p>
            ) : stats === null ? (
              <div role="alert" className="py-6">
                Records unavailable.{" "}
                <button
                  className="action"
                  onClick={() => {
                    setStats(undefined);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Retry
                </button>
              </div>
            ) : !recent.length ? (
              <div className="py-10 text-center">
                <Clock3 className="mx-auto mb-3 text-brand-600" />
                <h3 className="font-semibold">No records yet</h3>
                <p className="caption mt-1">
                  Symptom checks and report summaries will appear here.
                </p>
              </div>
            ) : (
              recent.map((item) => {
                const isCheck = item.itemCategory === "assessment";
                const Icon = isCheck ? Stethoscope : Files;
                return (
                  <button
                    className="record"
                    key={item.itemCategory + item.id}
                    onClick={() => onView(item)}
                  >
                    <Icon
                      size={18}
                      className="text-brand-600 dark:text-brand-300"
                    />
                    <span className="flex-1 min-w-0">
                      <strong className="block truncate">
                        {isCheck
                          ? item.symptoms.map((s) => s.name).join(", ") ||
                            "Symptom check"
                          : item.title}
                      </strong>
                      <span className="caption">
                        {isCheck ? "Symptom check" : "Report"} ·{" "}
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </span>
                    <span
                      className={
                        ["High", "Critical"].includes(item.overall_risk_level)
                          ? "urgent"
                          : "caption"
                      }
                    >
                      {item.overall_risk_level}
                    </span>
                    <ChevronRight size={15} />
                  </button>
                );
              })
            )}
          </section>
          {stats && (
            <section className="surface p-5">
              <h2>Activity</h2>
              <dl className="numbers">
                {[
                  ["Checks", stats.total_assessments],
                  ["Reports", stats.total_reports],
                  ["Messages", stats.total_chats],
                  ["Alerts", stats.emergency_alerts_count],
                ].map(([name, n]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>
              {stats.total_assessments > 0 && (
                <details className="caption">
                  <summary>Assessment trends</summary>
                  <p>Recorded risk levels</p>
                  <p>
                    {Object.entries(stats.risk_distribution)
                      .map(([name, n]) => name + " (" + n + ")")
                      .join(" · ")}
                  </p>
                  {[
                    ["Possible conditions", stats.top_predicted_conditions],
                    ["Suggested tests", stats.common_recommended_tests],
                  ].map(
                    ([title, items]) =>
                      items.length > 0 && (
                        <div key={title} className="mt-3">
                          <strong>{title}</strong>
                          {items.map((item) => (
                            <p key={item.name}>
                              {item.name} ({item.count})
                            </p>
                          ))}
                        </div>
                      ),
                  )}
                </details>
              )}
            </section>
          )}
        </div>
        <div className="space-y-5">
          <section className="surface">
            <img
              className="w-full aspect-[2/1] object-cover"
              src="/neighborhood.svg"
              alt=""
            />
            <div className="p-5">
              <h2>Nearby hospitals</h2>
              <p className="subtitle">
                Search an area or use your current location to compare
                distances.
              </p>
              <button
                className="primary w-full mt-5"
                onClick={() => onNavigate("hospitals")}
              >
                <MapPin size={17} />
                Find a hospital
              </button>
            </div>
          </section>
          <p className="caption">
            In an emergency, call local emergency services now. Do not wait for
            search results or an AI response.
          </p>
        </div>
      </div>
    </div>
  );
}
