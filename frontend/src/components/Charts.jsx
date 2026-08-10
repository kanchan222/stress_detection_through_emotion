import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Line, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
);

const Charts = ({ assessments }) => {
  if (!assessments || assessments.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>Complete assessments to see your charts</p>
      </div>
    );
  }

  const sortedData = [...assessments].reverse();
  const labels = sortedData.map((item) =>
    new Date(item.created_at).toLocaleDateString(),
  );

  // 1. Stress Percentage Graph Data
  const stressPercentageData = {
    labels: labels,
    datasets: [
      {
        label: "Stress Percentage (%)",
        data: sortedData.map((item) => item.score),
        borderColor: "rgb(59, 130, 246)", // Blue
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.3,
        fill: true,
        pointBackgroundColor: "rgb(59, 130, 246)",
        pointRadius: 4,
      },
    ],
  };

  const stressPercentageOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
      },
      title: {
        display: true,
        text: "Stress Percentage Graph",
        font: {
          size: 15,
          weight: "bold",
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: "Stress Percentage (%)",
        },
      },
    },
  };

  // 2. Emotion Trend Graph Data
  const emotionMap = {
    happy: 6,
    surprise: 5,
    neutral: 4,
    disgust: 3,
    sad: 2,
    fear: 1,
    angry: 0,
  };
  const emotionLabels = [
    "Angry",
    "Fear",
    "Sad",
    "Disgust",
    "Neutral",
    "Surprise",
    "Happy",
  ];

  const emotionValues = sortedData.map((item) => {
    let emotion = "neutral";
    if (item.stress_factors) {
      try {
        const factors = JSON.parse(item.stress_factors);
        emotion = factors.dominant_emotion || factors.emotion || "neutral";
        if (emotion === "surprised") emotion = "surprise";
      } catch (e) {}
    }
    return emotionMap[emotion] !== undefined ? emotionMap[emotion] : 4;
  });

  const emotionTrendData = {
    labels: labels,
    datasets: [
      {
        label: "Dominant Emotion State",
        data: emotionValues,
        borderColor: "rgb(139, 92, 246)", // Purple
        backgroundColor: "rgba(139, 92, 246, 0.1)",
        tension: 0.35,
        fill: false,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: "rgb(139, 92, 246)",
      },
    ],
  };

  const emotionTrendOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
      },
      title: {
        display: true,
        text: "Emotion Trend Graph",
        font: {
          size: 15,
          weight: "bold",
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const val = context.raw;
            return `Dominant Emotion: ${emotionLabels[val] || "Neutral"}`;
          },
        },
      },
    },
    scales: {
      y: {
        min: 0,
        max: 6,
        ticks: {
          stepSize: 1,
          callback: function (value) {
            return emotionLabels[value];
          },
        },
        title: {
          display: true,
          text: "Emotional State",
        },
      },
    },
  };

  // 3. Stress Level Distribution Doughnut
  const levelCounts = {};
  assessments.forEach((item) => {
    levelCounts[item.stress_level] = (levelCounts[item.stress_level] || 0) + 1;
  });

  const doughnutData = {
    labels: Object.keys(levelCounts),
    datasets: [
      {
        data: Object.values(levelCounts),
        backgroundColor: [
          "rgb(76, 175, 80)",
          "rgb(255, 167, 38)",
          "rgb(244, 67, 54)",
          "rgb(211, 47, 47)",
        ],
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
      title: {
        display: true,
        text: "Stress Level Breakdown",
        font: {
          size: 15,
          weight: "bold",
        },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="h-72">
          <Line data={stressPercentageData} options={stressPercentageOptions} />
        </div>
      </div>
      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="h-72">
          <Line data={emotionTrendData} options={emotionTrendOptions} />
        </div>
      </div>
      <div className="lg:col-span-2 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="h-72 max-w-md mx-auto">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>
    </div>
  );
};

export default Charts;
