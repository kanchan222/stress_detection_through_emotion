import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getStats, getRecentAssessments } from "../services/api";
import Charts from "./Charts";

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentAssessments, setRecentAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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
        getRecentAssessments(5),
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-2xl">
                  📋
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500 font-medium">
                    Total Assessments
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.total_assessments || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-2xl">
                  📊
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500 font-medium">
                    Average Score
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.average_score || "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-2xl">
                  🎯
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500 font-medium">
                    Current Level
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {getStressLevelIcon(stats?.current_stress_level)}
                    </span>
                    <p
                      className={`text-2xl font-bold ${getStressLevelColor(stats?.current_stress_level)}`}
                    >
                      {stats?.current_stress_level || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-center">
                <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center text-2xl">
                  📈
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gray-500 font-medium">Trend</p>
                  <p
                    className={`text-2xl font-bold ${getTrendColor(stats?.trend?.trend)}`}
                  >
                    {stats?.trend ? (
                      <>
                        <span className="mr-1">
                          {getTrendIcon(stats.trend.trend)}
                        </span>
                        {stats.trend.trend.charAt(0).toUpperCase() +
                          stats.trend.trend.slice(1)}
                      </>
                    ) : (
                      "Insufficient data"
                    )}
                  </p>
                </div>
              </div>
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
                {recentAssessments.map((assessment, index) => (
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
