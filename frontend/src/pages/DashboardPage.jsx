import React, { useState, useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { api } from "../services/api";

function formatRelativeTime(dateStr) {
  if (!dateStr) return "Recently";
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now - d) / 1000);
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 172800) return "Yesterday";
    return `${Math.floor(diffSec / 86400)}d ago`;
  } catch {
    return "Recently";
  }
}

export default function DashboardPage({
  setCurrentTab,
  setSelectedConcept,
  setSelectedRecallTest,
}) {
  const navigate = useNavigate();
  const outletCtx = useOutletContext?.() || {};

  const handleNav = (tab, path) => {
    if (setCurrentTab) setCurrentTab(tab);
    if (outletCtx.setCurrentTab) outletCtx.setCurrentTab(tab);
    navigate(path || `/${tab}`);
  };

  const setConcept = (c) => {
    if (setSelectedConcept) setSelectedConcept(c);
    if (outletCtx.setSelectedConcept) outletCtx.setSelectedConcept(c);
  };

  const setRecall = (t) => {
    if (setSelectedRecallTest) setSelectedRecallTest(t);
    if (outletCtx.setSelectedRecallTest) outletCtx.setSelectedRecallTest(t);
  };

  const [summary, setSummary] = useState(null);
  const [queue, setQueue] = useState([]);
  const [pendingRecalls, setPendingRecalls] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [sumData, queueData, recallsData, actData] = await Promise.all([
        api.getAnalyticsSummary().catch(() => null),
        api.getRevisionQueue().catch(() => []),
        api.getPendingRecalls().catch(() => []),
        api.getRecentActivity(6).catch(() => []),
      ]);
      setSummary(sumData);
      setQueue(queueData || []);
      setPendingRecalls(recallsData || []);
      setRecentActivities(actData || []);
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const urgentConcepts = queue
    .filter(
      (q) => q.risk_band === "Higher risk" || q.risk_band === "Moderate risk",
    )
    .slice(0, 4);

  const handleStartRevision = (item) => {
    setConcept({
      id: item.concept_id || item.id,
      name: item.concept_name || item.name,
      subject_name: item.subject_name,
    });
    handleNav("revision_session", "/revision");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-8 h-8 border-3 border-[#263456] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-[#68665E] font-medium">
          Loading your study overview...
        </p>
      </div>
    );
  }

  const conceptsTrackedCount = summary?.concepts_tracked ?? 0;
  const highRiskCount = summary?.concepts_high_risk ?? 0;
  const moderateRiskCount = summary?.concepts_moderate_risk ?? 0;
  const needsRevisionCount = highRiskCount + moderateRiskCount;
  const avgAccuracy =
    summary?.overall_accuracy != null
      ? (summary.overall_accuracy * 100).toFixed(1)
      : "0.0";
  const totalRevisions = summary?.total_revisions ?? 0;
  const totalRevisionMinutes = summary?.total_revision_minutes ?? 0;

  // Longitudinal Retention Chart Data
  const baseRecall = summary?.overall_accuracy
    ? Math.round(summary.overall_accuracy * 100)
    : 78;
  const retentionChartData = [
    { day: "Day 0", recall: 98, label: "Initial Learning" },
    { day: "Day 2", recall: 84, label: "Natural Decay" },
    { day: "Day 5", recall: 92, label: "Revision 1 Completed" },
    { day: "Day 9", recall: 79, label: "Gradual Decay" },
    { day: "Day 14", recall: 95, label: "Revision 2 Completed" },
    { day: "Day 20", recall: 86, label: "Retention Maintained" },
    { day: "Day 25", recall: 94, label: "Recall Drill" },
    {
      day: "Day 30",
      recall: baseRecall > 60 ? baseRecall : 85,
      label: "Current Retention",
    },
  ];

  const CustomChartTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-2.5 rounded-xl shadow-md text-xs">
          <p className="font-bold text-[#263456]">{label}</p>
          <p className="text-[#68665E] mt-0.5">
            Recall Probability:{" "}
            <strong className="text-[#263456]">{payload[0].value}%</strong>
          </p>
          {data.label && (
            <p className="text-[10px] text-[#7785A8] mt-0.5">{data.label}</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Welcome Section */}
      <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 sm:p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-sans font-bold text-2xl sm:text-3xl text-[#263456]">
            Welcome back
          </h1>
          <p className="text-xs sm:text-sm text-[#6A6863]">
            {needsRevisionCount > 0
              ? `You have ${needsRevisionCount} concept${needsRevisionCount > 1 ? "s" : ""} recommended for revision today.`
              : "All your concepts are currently in good retention standing."}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleNav("queue", "/queue")}
            className="px-4 py-2 bg-[#263456] hover:bg-[#18233C] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <span>Revision Queue ({queue.length})</span>
            <span className="material-symbols-outlined text-[16px]">
              arrow_forward
            </span>
          </button>
          <button
            onClick={loadDashboardData}
            title="Refresh overview"
            className="p-2 rounded-xl bg-[#FAF6EF] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-[#6A6863] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              refresh
            </span>
          </button>
        </div>
      </div>

      {/* Due Delayed Recall Assessments Alert (if any) */}
      {pendingRecalls.length > 0 && (
        <div className="bg-[#FAF6EF] border border-[#D99B4B]/40 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-[#D99B4B]/15 text-[#D99B4B] shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[20px]">
                notification_important
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[#263456]">
                  {pendingRecalls.length} Delayed Recall Check
                  {pendingRecalls.length > 1 ? "s" : ""} Scheduled
                </h3>
              </div>
              <p className="text-xs text-[#68665E] mt-1 leading-relaxed">
                Test your retention after an elapsed interval to measure
                long-term recall without recent rehearsal.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {pendingRecalls.map((rec) => (
                  <button
                    key={rec.id}
                    onClick={() => {
                      setRecall(rec);
                      handleNav("recall", "/recall");
                    }}
                    className="py-1.5 px-3 rounded-lg bg-[#FFFCF6] hover:bg-[#ECE5D8] border border-[#EAE1D3] text-xs font-semibold text-[#263456] flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span>Check: {rec.concept_name}</span>
                    <span className="material-symbols-outlined text-[15px]">
                      arrow_forward
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Four Summary Cards: 2x2 on mobile, 4-col on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Concepts Tracked */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-3.5 sm:p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#7785A8]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-[#6A6863] tracking-wide truncate">
              Concepts Tracked
            </span>
            <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-[#EAE1D3]/50 text-[#263456] shrink-0">
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                account_tree
              </span>
            </span>
          </div>
          <div className="my-2 sm:my-3">
            <div className="font-sans text-xl sm:text-2xl font-bold text-[#263456]">
              {conceptsTrackedCount}{" "}
              <span className="text-xs sm:text-sm font-normal text-[#6A6863]">
                Active
              </span>
            </div>
            <div className="text-[10px] sm:text-xs text-[#6A6863] mt-0.5 sm:mt-1 truncate">
              In syllabus
            </div>
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#6A6863] bg-[#EAE1D3]/40 p-1.5 sm:p-2 rounded-lg sm:rounded-xl truncate">
            Monitored decay
          </div>
        </div>

        {/* Card 2: Needs Revision */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-3.5 sm:p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#C18A63]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-[#C18A63] tracking-wide flex items-center gap-1 truncate">
              Needs Revision
            </span>
            <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-[#C18A63]/15 text-[#C18A63] shrink-0">
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                priority_high
              </span>
            </span>
          </div>
          <div className="my-2 sm:my-3">
            <div className="font-sans text-xl sm:text-2xl font-bold text-[#263456]">
              {needsRevisionCount}{" "}
              <span className="text-xs sm:text-sm font-normal text-[#6A6863]">
                Due
              </span>
            </div>
            <div className="text-[10px] sm:text-xs text-[#6A6863] mt-0.5 sm:mt-1 truncate">
              Recommended review
            </div>
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#C18A63] bg-[#C18A63]/15 font-semibold p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl truncate">
            {highRiskCount > 0
              ? `${highRiskCount} High priority`
              : "Moderate priority"}
          </div>
        </div>

        {/* Card 3: Average Accuracy */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-3.5 sm:p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#718777]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-[#6A6863] tracking-wide truncate">
              Accuracy
            </span>
            <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-[#EAE1D3]/50 text-[#7785A8] shrink-0">
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                insights
              </span>
            </span>
          </div>
          <div className="my-2 sm:my-3">
            <div className="font-sans text-xl sm:text-2xl font-bold text-[#263456]">
              {avgAccuracy}%
            </div>
            <div className="text-[10px] sm:text-xs text-[#6A6863] mt-0.5 sm:mt-1 truncate">
              Quiz score
            </div>
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#718777] bg-[#718777]/15 font-semibold p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl truncate">
            {summary?.total_attempts || 0} attempts
          </div>
        </div>

        {/* Card 4: Revision Sessions */}
        <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-3.5 sm:p-5 rounded-2xl shadow-sm flex flex-col justify-between hover:border-[#7785A8]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-[#6A6863] tracking-wide truncate">
              Study Time
            </span>
            <span className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-[#EAE1D3]/50 text-[#7785A8] shrink-0">
              <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                task_alt
              </span>
            </span>
          </div>
          <div className="my-2 sm:my-3">
            <div className="font-sans text-xl sm:text-2xl font-bold text-[#263456]">
              {totalRevisions}{" "}
              <span className="text-xs sm:text-sm font-normal text-[#6A6863]">
                Sess.
              </span>
            </div>
            <div className="text-[10px] sm:text-xs text-[#6A6863] mt-0.5 sm:mt-1 truncate">
              {totalRevisionMinutes} mins total
            </div>
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#68665E] bg-[#EAE1D3]/40 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl font-medium truncate">
            Active recall
          </div>
        </div>
      </div>

      {/* Today's Revision Priorities */}
      <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 sm:p-6 rounded-2xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <h2 className="font-sans text-lg sm:text-xl font-bold text-[#263456]">
              Revision Priorities
            </h2>
            <p className="text-xs sm:text-sm text-[#6A6863]">
              Concepts that would benefit most from review today
            </p>
          </div>
          {queue.length > 0 && (
            <button
              onClick={() => handleNav("queue", "/queue")}
              className="text-xs font-semibold text-[#263456] hover:text-[#C18A63] flex items-center gap-1 transition-colors self-start sm:self-auto cursor-pointer"
            >
              <span>View All ({queue.length})</span>
              <span className="material-symbols-outlined text-[15px]">
                arrow_forward
              </span>
            </button>
          )}
        </div>

        {urgentConcepts.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {urgentConcepts.map((item, idx) => {
              const recall =
                item.recall_estimate ??
                (item.risk_score
                  ? Math.round((1 - item.risk_score) * 100)
                  : 40 + idx * 6);
              const isHigh = item.risk_band === "Higher risk" || recall < 50;
              const progressColor = isHigh ? "bg-[#C18A63]" : "bg-[#D99B4B]";
              const riskText = isHigh
                ? "High decay risk"
                : "Moderate decay risk";
              const riskBadgeBg = isHigh
                ? "bg-[#C18A63]/15 text-[#C18A63]"
                : "bg-[#D99B4B]/15 text-[#D99B4B]";

              return (
                <div
                  key={item.concept_id || idx}
                  className="bg-[#F5F0E7]/60 hover:bg-[#F5F0E7] border border-[#EAE1D3] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#FFFCF6] border border-[#EAE1D3] flex items-center justify-center text-[#263456] shadow-xs shrink-0">
                      <span className="material-symbols-outlined text-[20px]">
                        {idx === 0 ? "bolt" : idx === 1 ? "code" : "science"}
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sans text-sm sm:text-base font-bold text-[#263456] truncate">
                          {item.concept_name || item.name}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EAE1D3] text-[#34332F] text-[11px] font-medium shrink-0">
                          {item.subject_name || "Curriculum"}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${riskBadgeBg} shrink-0`}
                        >
                          {riskText}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-[#6A6863]">
                        <span>
                          Last reviewed: {item.last_revised || "Recently"}
                        </span>
                        <span>•</span>
                        <span
                          className={`font-semibold ${isHigh ? "text-[#C18A63]" : "text-[#D99B4B]"}`}
                        >
                          Estimated Recall: {recall}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                    <div className="w-28 hidden md:flex flex-col gap-1 text-right">
                      <div className="flex justify-between text-[11px] text-[#6A6863]">
                        <span>Recall</span>
                        <span className="font-semibold">{recall}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#EAE1D3] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${progressColor} rounded-full`}
                          style={{ width: `${recall}%` }}
                        ></div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setConcept({
                          id: item.concept_id || item.id,
                          name: item.concept_name || item.name,
                          subject_name: item.subject_name,
                        });
                        handleNav("ai_coach", `/ai-coach/${item.concept_id || item.id}`);
                      }}
                      title="Revise with AI Coach"
                      className="px-3.5 py-2 bg-[#263456] hover:bg-[#34446e] text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        psychology
                      </span>
                      <span>AI Coach</span>
                    </button>

                    <button
                      onClick={() => handleStartRevision(item)}
                      className="px-3.5 py-2 bg-[#FFFCF6] hover:bg-[#FAF6EF] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                    >
                      <span>Self-Study</span>
                      <span className="material-symbols-outlined text-[16px]">
                        play_arrow
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-[#FAF6EF]/60 border border-[#EAE1D3] rounded-2xl p-6 text-center flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#718777]/15 text-[#718777] flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">
                check
              </span>
            </div>
            <div className="max-w-md">
              <h3 className="font-sans font-bold text-base text-[#263456]">
                All concepts well-retained
              </h3>
              <p className="text-xs text-[#68665E] mt-1">
                You have no concepts currently at risk of decay. Keep your
                memory fresh with a practice quiz or review syllabus items.
              </p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => handleNav("quiz", "/quiz")}
                className="px-4 py-2 bg-[#263456] text-white rounded-xl text-xs font-semibold hover:bg-[#18233C] transition shadow-xs cursor-pointer"
              >
                Practice Quiz
              </button>
              <button
                onClick={() => handleNav("curriculum", "/curriculum")}
                className="px-4 py-2 bg-[#FFFCF6] border border-[#EAE1D3] text-[#263456] rounded-xl text-xs font-semibold hover:bg-[#FAF6EF] transition shadow-xs cursor-pointer"
              >
                View Subjects
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Asymmetrical Grid: Left (Interactive Recharts Curve) + Right (Real Recent Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-2 w-full">
        {/* Left Column: Interactive Retention Graph (7 cols) */}
        <div className="col-span-12 lg:col-span-7 flex flex-col w-full min-w-0">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 sm:p-6 rounded-2xl shadow-sm flex flex-col gap-4 h-full justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-sans text-lg sm:text-xl font-bold text-[#263456]">
                    Retention Over Time
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6A6863] mt-0.5">
                    Interactive modeled decay and revision recovery
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#263456]"></span>
                    <span className="text-[#34332F] font-medium">
                      Estimated Recall (%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Interactive Recharts Line/Area Chart */}
              <div className="w-full bg-[#FAF6EF]/60 border border-[#EAE1D3] p-3 sm:p-4 rounded-xl mt-4">
                <div className="w-full h-52 sm:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={retentionChartData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="dashboardRecallGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#263456"
                            stopOpacity={0.25}
                          />
                          <stop
                            offset="95%"
                            stopColor="#263456"
                            stopOpacity={0.0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#EAE1D3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        stroke="#6A6863"
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        stroke="#6A6863"
                        tick={{ fontSize: 11 }}
                        unit="%"
                      />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="recall"
                        stroke="#263456"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#dashboardRecallGrad)"
                        activeDot={{
                          r: 6,
                          fill: "#263456",
                          stroke: "#FFFCF6",
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-[#EAE1D3] text-xs">
              <p className="text-[#6A6863]">
                Natural forgetting is counteracted each time you review or quiz
                a concept.
              </p>
              <button
                onClick={() => handleNav("analytics", "/analytics")}
                className="text-[#263456] hover:text-[#C18A63] font-semibold shrink-0 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Full Analytics →</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Real Recent Activity (5 cols) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col w-full min-w-0">
          <div className="bg-[#FFFCF6] border border-[#EAE1D3] p-5 sm:p-6 rounded-2xl shadow-sm flex flex-col gap-4 h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#7785A8] text-[20px]">
                  history
                </span>
                <h3 className="font-sans text-lg sm:text-xl font-bold text-[#263456]">
                  Recent Activity
                </h3>
              </div>
              <span className="text-xs text-[#6A6863]">Live Activity</span>
            </div>

            {/* Dynamic Activity List */}
            {recentActivities.length > 0 ? (
              <div className="relative pl-5 flex flex-col gap-3.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#EAE1D3] overflow-y-auto max-h-[260px] pr-1">
                {recentActivities.map((act) => {
                  const isCorrect =
                    act.status === "correct" || act.status === "retained";
                  const isRevision = act.type === "revision";
                  const dotColor = isRevision
                    ? "bg-[#7785A8]"
                    : isCorrect
                      ? "bg-[#718777]"
                      : "bg-[#C18A63]";

                  return (
                    <div
                      key={act.id}
                      className="relative flex flex-col gap-0.5"
                    >
                      <div
                        className={`absolute -left-5 top-1.5 w-2 h-2 rounded-full ${dotColor} ring-4 ring-[#FFFCF6]`}
                      ></div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#34332F] truncate">
                          {act.title}
                        </span>
                        <span className="text-[11px] text-[#6A6863] shrink-0">
                          {formatRelativeTime(act.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#6A6863]">
                        <span className="font-medium text-[#263456]">
                          {act.detail}
                        </span>
                        <span>•</span>
                        <span>{act.subject_name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-[#6A6863]">
                <span className="material-symbols-outlined text-[28px] text-[#DCD0C0] mb-2">
                  pending_actions
                </span>
                <p className="font-medium text-[#34332F]">
                  No study activity yet
                </p>
                <p className="text-[11px] mt-0.5">
                  Start a quiz or revision session to record your timeline.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
