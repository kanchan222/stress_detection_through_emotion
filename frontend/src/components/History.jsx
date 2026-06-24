import { useState, useEffect } from "react";
import { getHistory } from "../services/api";

const History = () => {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, [page]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await getHistory(page, 10);
      if (response.success) {
        setAssessments(response.data.assessments || []);
        setTotalPages(response.data.pages || 1);
      } else {
        setError(response.error || "Failed to load history");
      }
    } catch (err) {
      setError("Failed to load history");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Function to download all history as CSV
  const downloadCSV = async () => {
    try {
      setDownloading(true);

      // Fetch all assessments (no pagination limit)
      const response = await getHistory(1, 1000); // Get up to 1000 records

      if (!response.success || !response.data.assessments) {
        alert("Failed to fetch data for CSV export");
        setDownloading(false);
        return;
      }

      const allAssessments = response.data.assessments;

      if (allAssessments.length === 0) {
        alert("No data to export");
        setDownloading(false);
        return;
      }

      // Define CSV headers
      const headers = [
        "Date & Time",
        "Stress Score",
        "Stress Level",
        "Heart Rate (BPM)",
        "Sleep Quality (1-10)",
        "Anxiety Level (1-10)",
        "Physical Activity (mins)",
        "Work Hours",
        "Stress Factors",
      ];

      // Map data to rows
      const rows = allAssessments.map((item) => [
        new Date(item.created_at).toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        item.score || "N/A",
        item.stress_level || "N/A",
        item.heart_rate || "N/A",
        item.sleep_quality || "N/A",
        item.anxiety_level || "N/A",
        item.physical_activity || "N/A",
        item.work_hours || "N/A",
        item.stress_factors || "",
      ]);

      // Build CSV content
      let csvContent = headers.join(",") + "\n";

      rows.forEach((row) => {
        // Escape fields that contain commas or quotes
        const escapedRow = row.map((field) => {
          if (
            typeof field === "string" &&
            (field.includes(",") || field.includes('"') || field.includes("\n"))
          ) {
            return `"${field.replace(/"/g, '""')}"`;
          }
          return field;
        });
        csvContent += escapedRow.join(",") + "\n";
      });

      // Create and download the file
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `stress_assessment_history_${new Date().toISOString().split("T")[0]}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error downloading CSV:", err);
      alert("Failed to download CSV. Please try again.");
    } finally {
      setDownloading(false);
    }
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading && assessments.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-600 px-6 py-4 rounded-xl">
        <p className="font-semibold">Error loading history</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={fetchHistory}
          className="mt-3 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 md:p-8 animate-fade-in">
      {/* Header with Export Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Assessment History
          </h2>
          <p className="mt-1 text-gray-500">
            Track your stress levels over time
          </p>
        </div>
        {assessments.length > 0 && (
          <button
            onClick={downloadCSV}
            disabled={downloading}
            className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-medium rounded-xl shadow-lg shadow-emerald-500/25 transition-all duration-200 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Exporting...
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Export CSV
              </>
            )}
          </button>
        )}
      </div>

      {assessments.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-7xl mb-6">📋</div>
          <h3 className="text-xl font-semibold text-gray-700">
            No Assessments Found
          </h3>
          <p className="mt-2 text-gray-500">
            Complete your first camera assessment to start tracking your stress.
          </p>
          <button
            onClick={() => (window.location.href = "/camera-assessment")}
            className="mt-6 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:shadow-xl"
          >
            📷 Start Assessment
          </button>
        </div>
      ) : (
        <>
          {/* Stats Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-medium">Total Records</p>
              <p className="text-xl font-bold text-gray-900">
                {assessments.length}
              </p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-medium">Average Score</p>
              <p className="text-xl font-bold text-gray-900">
                {Math.round(
                  assessments.reduce((sum, a) => sum + a.score, 0) /
                    assessments.length,
                )}
              </p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-medium">Latest Level</p>
              <div className="flex items-center gap-1">
                <span>{getStressLevelIcon(assessments[0]?.stress_level)}</span>
                <p className="text-xl font-bold text-gray-900">
                  {assessments[0]?.stress_level || "N/A"}
                </p>
              </div>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-medium">Highest Score</p>
              <p className="text-xl font-bold text-rose-500">
                {Math.max(...assessments.map((a) => a.score))}
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Level
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Heart Rate
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Sleep Quality
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Anxiety Level
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    Physical Activity
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    Work Hours
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {assessments.map((assessment) => (
                  <tr
                    key={assessment.id}
                    className="hover:bg-gray-50 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
                      {formatDate(assessment.created_at)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {assessment.score}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStressLevelBg(assessment.stress_level)}`}
                      >
                        {assessment.stress_level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap hidden sm:table-cell">
                      {assessment.heart_rate || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap hidden md:table-cell">
                      {assessment.sleep_quality || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap hidden md:table-cell">
                      {assessment.anxiety_level || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap hidden lg:table-cell">
                      {assessment.physical_activity || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap hidden lg:table-cell">
                      {assessment.work_hours || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default History;
