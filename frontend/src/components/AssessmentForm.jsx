import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { submitAssessment } from "../services/api";

const AssessmentForm = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    heart_rate: 72,
    sleep_quality: 7,
    anxiety_level: 5,
    physical_activity: 30,
    work_hours: 8,
    stress_factors: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "stress_factors" ? value : Number(value),
    }));
  };

  const getStressLevelColor = (level) => {
    const colors = {
      Low: "text-green-500",
      Moderate: "text-yellow-500",
      High: "text-red-500",
      Severe: "text-red-700",
    };
    return colors[level] || "text-gray-500";
  };

  const getPriorityColor = (priority) => {
    const colors = {
      high: "border-l-4 border-red-500 bg-red-50",
      medium: "border-l-4 border-yellow-500 bg-yellow-50",
      low: "border-l-4 border-blue-500 bg-blue-50",
    };
    return colors[priority] || "border-l-4 border-gray-300";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await submitAssessment(formData);
      if (response.success) {
        setResult(response.data);
        setTimeout(() => {
          navigate("/");
        }, 5000);
      } else {
        setError(response.error || "Assessment failed");
      }
    } catch (err) {
      setError(err.error || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 animate-fade-in">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Stress Assessment
          </h2>
          <p className="mt-2 text-gray-600">
            Fill in the details below to assess your stress level
          </p>
        </div>

        {result ? (
          <div className="space-y-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <span className="text-3xl">✅</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900">
                Assessment Complete!
              </h3>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <div className="text-center">
                <div className="inline-block">
                  <div className="w-32 h-32 rounded-full border-8 border-blue-500 flex items-center justify-center mx-auto">
                    <div className="text-center">
                      <span className="block text-3xl font-bold text-gray-900">
                        {result.stress_score}
                      </span>
                      <span className="text-xs text-gray-600">
                        Stress Score
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <span
                    className={`text-xl font-semibold ${getStressLevelColor(result.stress_level)}`}
                  >
                    {result.stress_level}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                Recommendations:
              </h4>
              <div className="space-y-3">
                {result.recommendations.map((rec, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg ${getPriorityColor(rec.priority)}`}
                  >
                    <h5 className="font-medium text-gray-900">{rec.title}</h5>
                    <p className="text-sm text-gray-600 mt-1">
                      {rec.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-center text-sm text-gray-500 animate-pulse">
              Redirecting to dashboard in a few seconds...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="heart_rate"
                  className="block text-sm font-medium text-gray-700"
                >
                  ❤️ Heart Rate (BPM)
                </label>
                <input
                  type="number"
                  id="heart_rate"
                  name="heart_rate"
                  value={formData.heart_rate}
                  onChange={handleChange}
                  min="30"
                  max="250"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <span className="text-xs text-gray-500">
                  Normal: 60-100 BPM
                </span>
              </div>

              <div>
                <label
                  htmlFor="sleep_quality"
                  className="block text-sm font-medium text-gray-700"
                >
                  😴 Sleep Quality (1-10)
                </label>
                <div className="mt-1">
                  <input
                    type="range"
                    id="sleep_quality"
                    name="sleep_quality"
                    value={formData.sleep_quality}
                    onChange={handleChange}
                    min="1"
                    max="10"
                    step="1"
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Poor</span>
                    <span className="font-medium text-gray-700">
                      {formData.sleep_quality}
                    </span>
                    <span>Excellent</span>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="anxiety_level"
                  className="block text-sm font-medium text-gray-700"
                >
                  😰 Anxiety Level (1-10)
                </label>
                <div className="mt-1">
                  <input
                    type="range"
                    id="anxiety_level"
                    name="anxiety_level"
                    value={formData.anxiety_level}
                    onChange={handleChange}
                    min="1"
                    max="10"
                    step="1"
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Low</span>
                    <span className="font-medium text-gray-700">
                      {formData.anxiety_level}
                    </span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="physical_activity"
                  className="block text-sm font-medium text-gray-700"
                >
                  🏃 Physical Activity (minutes/day)
                </label>
                <input
                  type="number"
                  id="physical_activity"
                  name="physical_activity"
                  value={formData.physical_activity}
                  onChange={handleChange}
                  min="0"
                  max="240"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <span className="text-xs text-gray-500">
                  Recommended: 30+ minutes
                </span>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="work_hours"
                  className="block text-sm font-medium text-gray-700"
                >
                  💼 Work Hours (hours/day)
                </label>
                <input
                  type="number"
                  id="work_hours"
                  name="work_hours"
                  value={formData.work_hours}
                  onChange={handleChange}
                  min="0"
                  max="24"
                  step="0.5"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <span className="text-xs text-gray-500">
                  Recommended: 6-8 hours
                </span>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="stress_factors"
                  className="block text-sm font-medium text-gray-700"
                >
                  📝 Stress Factors
                </label>
                <textarea
                  id="stress_factors"
                  name="stress_factors"
                  value={formData.stress_factors}
                  onChange={handleChange}
                  rows="3"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Describe any specific stress factors..."
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Analyzing...
                </div>
              ) : (
                "Submit Assessment"
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AssessmentForm;
