import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getStats, getRecentAssessments } from "../services/api";
import Charts from "./Charts";

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentAssessments, setRecentAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportPeriod, setReportPeriod] = useState("daily");
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [statsResponse, recentResponse] = await Promise.all([
        getStats(),
        getRecentAssessments(50),
      ]);

      if (statsResponse.success) {
        setStats(statsResponse.data);
      }

      if (recentResponse.success) {
        setRecentAssessments(recentResponse.data.assessments || []);
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.error || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const getStressLevelColor = (level) => {
    const colors = {
      Low: "text-emerald-500",
      Moderate: "text-amber-500",
      High: "text-rose-500",
      Severe: "text-red-700",
    };
    return colors[level] || "text-gray-500";
  };

  const getStressLevelBg = (level) => {
    const colors = {
      Low: "bg-emerald-100 text-emerald-700",
      Moderate: "bg-amber-100 text-amber-700",
      High: "bg-rose-100 text-rose-700",
      Severe: "bg-red-200 text-red-800",
    };
    return colors[level] || "bg-gray-100 text-gray-700";
  };

  const getStressLevelIcon = (level) => {
    const icons = {
      Low: "😊",
      Moderate: "😐",
      High: "😰",
      Severe: "😫",
    };
    return icons[level] || "❓";
  };

  const getTrendIcon = (trend) => {
    if (trend === "increasing") return "📈";
    if (trend === "decreasing") return "📉";
    return "➡️";
  };

  const getTrendColor = (trend) => {
    if (trend === "increasing") return "text-rose-500";
    if (trend === "decreasing") return "text-emerald-500";
    return "text-gray-500";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-600 px-6 py-4 rounded-xl">
        <p className="font-semibold">Error loading dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="mt-3 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Monitor your stress levels and well-being
          </p>
        </div>
        <button
          onClick={() => navigate("/camera-assessment")}
          className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:shadow-xl hover:scale-[1.02]"
        >
          <span className="mr-2 text-xl">📷</span>
          Start Camera Assessment
        </button>
      </div>

      {stats && stats.total_assessments === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
          <div className="text-7xl mb-6">🧘</div>
          <h2 className="text-2xl font-semibold text-gray-700">
            Welcome to Your Stress Dashboard
          </h2>
          <p className="mt-2 text-gray-500 max-w-md mx-auto">
            Start your first stress assessment using your camera to get
            personalized insights and recommendations.
          </p>
          <button
            onClick={() => navigate("/camera-assessment")}
            className="mt-6 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:shadow-xl hover:scale-[1.02]"
          >
            📷 Start Assessment
          </button>
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-xl">
                  📋
                </div>
                <div className="ml-3">
                  <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Total Assessments
                  </p>
                  <p className="text-xl font-black text-gray-900 mt-0.5">
                    {stats?.total_assessments || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-xl">
                  📊
                </div>
                <div className="ml-3">
                  <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Average Score
                  </p>
                  <p className="text-xl font-black text-gray-900 mt-0.5">
                    {stats?.average_score || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-xl">
                  🎯
                </div>
                <div className="ml-3">
                  <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Current Level
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-lg">
                      {getStressLevelIcon(stats?.current_stress_level)}
                    </span>
                    <p
                      className={`text-xl font-black ${getStressLevelColor(stats?.current_stress_level)}`}
                    >
                      {stats?.current_stress_level || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center text-xl">
                  📈
                </div>
                <div className="ml-3">
                  <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Trend
                  </p>
                  <p
                    className={`text-xl font-black mt-0.5 ${getTrendColor(stats?.trend?.trend)}`}
                  >
                    {stats?.trend ? (
                      <>
                        <span className="mr-0.5">
                          {getTrendIcon(stats.trend.trend)}
                        </span>
                        {stats.trend.trend.charAt(0).toUpperCase() +
                          stats.trend.trend.slice(1)}
                      </>
                    ) : (
                      "No Data"
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-xl">
                  🚨
                </div>
                <div className="ml-3">
                  <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
                    Total Stress Count
                  </p>
                  <p className="text-xl font-black text-rose-600 mt-0.5">
                    {stats?.total_stress_count || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Meter & Reports Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Stress Level Meter Card */}
            <div className="bg-white rounded-3xl shadow-sm p-6 border border-gray-100 flex flex-col items-center justify-center">
              <h2 className="text-base font-semibold text-gray-900 mb-4 self-start">
                Stress Level Meter
              </h2>
              {(() => {
                const score = stats?.latest_score || 0;
                const angle = (score / 100) * 180 - 90;
                let color = "#10B981"; // Emerald
                let level = "Low";
                if (score >= 65) {
                  color = "#EF4444";
                  level = "Severe";
                } else if (score >= 45) {
                  color = "#F43F5E";
                  level = "High";
                } else if (score >= 25) {
                  color = "#F59E0B";
                  level = "Moderate";
                }

                return (
                  <div className="flex flex-col items-center justify-center w-full">
                    <div className="relative w-56 h-32 flex items-center justify-center overflow-hidden">
                      <svg className="w-full h-full" viewBox="0 0 100 50">
                        <path
                          d="M 10 50 A 40 40 0 0 1 90 50"
                          fill="none"
                          stroke="#F1F5F9"
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M 10 50 A 40 40 0 0 1 90 50"
                          fill="none"
                          stroke={color}
                          strokeWidth="8"
                          strokeDasharray="125"
                          strokeDashoffset={125 - 125 * (score / 100)}
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                        />
                      </svg>
                      {/* Pointer needle */}
                      <div
                        className="absolute bottom-0 w-1.5 h-16 bg-slate-800 origin-bottom rounded-full transition-transform duration-1000 ease-out"
                        style={{
                          transform: `rotate(${angle}deg)`,
                          bottom: "4px",
                        }}
                      />
                      {/* Center hub */}
                      <div
                        className="absolute bottom-0 w-4.5 h-4.5 bg-slate-800 rounded-full border border-white"
                        style={{ bottom: "2px" }}
                      />
                    </div>
                    <div className="mt-4 text-center">
                      <span className="text-3xl font-black text-gray-800">
                        {score}
                      </span>
                      <span className="text-sm text-gray-500 ml-1">/ 100</span>
                      <div
                        className="text-sm font-bold uppercase tracking-wider mt-1 px-3 py-1 rounded-full inline-block"
                        style={{ backgroundColor: `${color}15`, color }}
                      >
                        {level} Stress
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Daily/Weekly/Monthly Reports Card */}
            <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-gray-900">
                  Stress Reports
                </h2>
                <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
                  {["daily", "weekly", "monthly"].map((reportTab) => (
                    <button
                      key={reportTab}
                      onClick={() => setReportPeriod(reportTab)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all duration-200 ${
                        reportPeriod === reportTab
                          ? "bg-white text-indigo-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {reportTab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Render Selected Report Tab */}
              {stats?.reports?.[reportPeriod] ? (
                <div className="space-y-4">
                  <div className="h-44 flex items-end justify-between gap-2 pt-4 px-2 border-b border-slate-100">
                    {stats.reports[reportPeriod].map((dataPoint, idx) => {
                      const percentage = dataPoint.average;
                      let barColor = "bg-emerald-500";
                      if (percentage >= 65) barColor = "bg-rose-500";
                      else if (percentage >= 45) barColor = "bg-pink-500";
                      else if (percentage >= 25) barColor = "bg-amber-500";

                      return (
                        <div
                          key={idx}
                          className="flex-1 flex flex-col items-center group relative h-full justify-end"
                        >
                          {/* Tooltip */}
                          <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10 text-center whitespace-nowrap shadow">
                            <span className="font-bold">{percentage}%</span>{" "}
                            Average
                            <div className="text-[9px] text-slate-300">
                              ({dataPoint.count} assessments)
                            </div>
                          </div>

                          {/* Bar */}
                          <div
                            className={`w-full max-w-[32px] rounded-t-lg transition-all duration-700 ${barColor}`}
                            style={{ height: `${Math.max(8, percentage)}%` }}
                          />

                          {/* Label */}
                          <span className="text-[10px] text-slate-500 font-semibold mt-2 text-center w-full truncate">
                            {dataPoint.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-400 text-center font-medium">
                    Hover over bars to view average stress scores and assessment
                    counts
                  </p>
                </div>
              ) : (
                <div className="h-44 flex items-center justify-center text-slate-400 text-sm">
                  No report data available for this period.
                </div>
              )}
            </div>
          </div>

          {/* Charts Section */}
          {recentAssessments.length > 0 && (
            <div className="bg-white rounded-3xl shadow-sm p-6 border border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Stress Trends
              </h2>
              <Charts assessments={recentAssessments} />
            </div>
          )}

          {/* Recent Assessments */}
          <div className="bg-white rounded-3xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Recent Assessments
                </h2>
                <p className="text-sm text-gray-500">
                  Your latest stress analysis results
                </p>
              </div>
              <button
                onClick={() => navigate("/history")}
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 transition-colors"
              >
                View All
                <span className="text-lg">→</span>
              </button>
            </div>

            {recentAssessments.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No recent assessments found
              </p>
            ) : (
              <div className="space-y-3">
                {recentAssessments.slice(0, 5).map((assessment, index) => (
                  <div
                    key={assessment.id || index}
                    className="flex items-center justify-between py-4 px-5 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-lg group-hover:bg-gray-300 transition-colors">
                        {getStressLevelIcon(assessment.stress_level)}
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-900">
                            Score: {assessment.score}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStressLevelBg(assessment.stress_level)}`}
                          >
                            {assessment.stress_level}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(assessment.created_at).toLocaleString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;

// import { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import { getStats, getRecentAssessments } from "../services/api";
// import Charts from "./Charts";

// const Dashboard = () => {
//   const [stats, setStats] = useState(null);
//   const [recentAssessments, setRecentAssessments] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [reportPeriod, setReportPeriod] = useState("daily");
//   const navigate = useNavigate();

//   useEffect(() => {
//     fetchDashboardData();
//   }, []);

// useEffect(() => {
//   if (recentAssessments.length > 0) {
//     console.log(
//       "🔍 First assessment FULL data:",
//       JSON.stringify(recentAssessments[0], null, 2),
//     );
//     console.log("🔍 All keys:", Object.keys(recentAssessments[0]));
//   }
// }, [recentAssessments]);

//   const fetchDashboardData = async () => {
//     try {
//       setLoading(true);
//       setError("");

//       const [statsResponse, recentResponse] = await Promise.all([
//         getStats(),
//         getRecentAssessments(50),
//       ]);

//       if (statsResponse.success) {
//         setStats(statsResponse.data);
//       }

//       if (recentResponse.success) {
//         setRecentAssessments(recentResponse.data.assessments || []);
//       }
//     } catch (err) {
//       console.error("Dashboard error:", err);
//       setError(err.error || "Failed to load dashboard data");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getStressLevelColor = (level) => {
//     const colors = {
//       Low: "text-emerald-500",
//       Moderate: "text-amber-500",
//       High: "text-rose-500",
//       Severe: "text-red-700",
//     };
//     return colors[level] || "text-gray-500";
//   };

//   const getStressLevelBg = (level) => {
//     const colors = {
//       Low: "bg-emerald-100 text-emerald-700",
//       Moderate: "bg-amber-100 text-amber-700",
//       High: "bg-rose-100 text-rose-700",
//       Severe: "bg-red-200 text-red-800",
//     };
//     return colors[level] || "bg-gray-100 text-gray-700";
//   };

//   const getStressLevelIcon = (level) => {
//     const icons = {
//       Low: "😊",
//       Moderate: "😐",
//       High: "😰",
//       Severe: "😫",
//     };
//     return icons[level] || "❓";
//   };

//   const getTrendIcon = (trend) => {
//     if (trend === "increasing") return "📈";
//     if (trend === "decreasing") return "📉";
//     return "➡️";
//   };

//   const getTrendColor = (trend) => {
//     if (trend === "increasing") return "text-rose-500";
//     if (trend === "decreasing") return "text-emerald-500";
//     return "text-gray-500";
//   };

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center h-96">
//         <div className="text-center">
//           <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
//           <p className="mt-4 text-gray-600 font-medium">
//             Loading your dashboard...
//           </p>
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="bg-rose-50 border border-rose-200 text-rose-600 px-6 py-4 rounded-xl">
//         <p className="font-semibold">Error loading dashboard</p>
//         <p className="text-sm mt-1">{error}</p>
//         <button
//           onClick={fetchDashboardData}
//           className="mt-3 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm transition-colors"
//         >
//           Retry
//         </button>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6 animate-fade-in">
//       {/* Header */}
//       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
//         <div>
//           <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
//           <p className="text-gray-500 mt-1">
//             Monitor your stress levels and well-being
//           </p>
//         </div>
//         <button
//           onClick={() => navigate("/camera-assessment")}
//           className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:shadow-xl hover:scale-[1.02]"
//         >
//           <span className="mr-2 text-xl">📷</span>
//           Start Camera Assessment
//         </button>
//       </div>

//       {stats && stats.total_assessments === 0 ? (
//         <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
//           <div className="text-7xl mb-6">🧘</div>
//           <h2 className="text-2xl font-semibold text-gray-700">
//             Welcome to Your Stress Dashboard
//           </h2>
//           <p className="mt-2 text-gray-500 max-w-md mx-auto">
//             Start your first stress assessment using your camera to get
//             personalized insights and recommendations.
//           </p>
//           <button
//             onClick={() => navigate("/camera-assessment")}
//             className="mt-6 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:shadow-xl hover:scale-[1.02]"
//           >
//             📷 Start Assessment
//           </button>
//         </div>
//       ) : (
//         <>
//           {/* Stats Grid */}
//           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
//             {/* ... your existing stats cards ... */}
//           </div>

//           {/* Meter & Reports Row */}
//           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//             {/* Stress Level Meter Card */}
//             {/* ... your existing meter card ... */}

//             {/* Daily/Weekly/Monthly Reports Card */}
//             {/* ... your existing reports card ... */}
//           </div>

//           {/* Charts Section - THIS IS WHERE THE FIX IS NEEDED */}
//           {recentAssessments.length > 0 && (
//             <div className="bg-white rounded-3xl shadow-sm p-6 border border-gray-100">
//               <h2 className="text-lg font-semibold text-gray-900 mb-4">
//                 Emotion Trends
//               </h2>
//               <Charts assessments={recentAssessments} />
//             </div>
//           )}

//           {/* Recent Assessments */}
//           {/* ... your existing recent assessments ... */}
//         </>
//       )}
//     </div>
//   );
// };

// export default Dashboard;
