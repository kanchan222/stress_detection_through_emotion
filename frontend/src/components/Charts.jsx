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
import { Line, Bar, Doughnut } from "react-chartjs-2";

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

  // Line Chart Data
  const lineChartData = {
    labels: labels,
    datasets: [
      {
        label: "Stress Score",
        data: sortedData.map((item) => item.score),
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          font: {
            size: 12,
          },
        },
      },
      title: {
        display: true,
        text: "Stress Score Trend",
        font: {
          size: 16,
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
          text: "Score",
        },
      },
    },
  };

  // Bar Chart Data
  const levelCounts = {};
  assessments.forEach((item) => {
    levelCounts[item.stress_level] = (levelCounts[item.stress_level] || 0) + 1;
  });

  const barChartData = {
    labels: Object.keys(levelCounts),
    datasets: [
      {
        label: "Number of Assessments",
        data: Object.values(levelCounts),
        backgroundColor: [
          "rgba(76, 175, 80, 0.7)",
          "rgba(255, 167, 38, 0.7)",
          "rgba(244, 67, 54, 0.7)",
          "rgba(211, 47, 47, 0.7)",
        ],
        borderColor: [
          "rgb(76, 175, 80)",
          "rgb(255, 167, 38)",
          "rgb(244, 67, 54)",
          "rgb(211, 47, 47)",
        ],
        borderWidth: 2,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: "Stress Level Distribution",
        font: {
          size: 16,
          weight: "bold",
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Count",
        },
      },
    },
  };

  // Doughnut Chart Data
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
        labels: {
          font: {
            size: 12,
          },
        },
      },
      title: {
        display: true,
        text: "Stress Level Breakdown",
        font: {
          size: 16,
          weight: "bold",
        },
      },
    },
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white p-4 rounded-xl">
        <div className="h-64">
          <Line data={lineChartData} options={lineChartOptions} />
        </div>
      </div>
      <div className="bg-white p-4 rounded-xl">
        <div className="h-64">
          <Bar data={barChartData} options={barChartOptions} />
        </div>
      </div>
      <div className="lg:col-span-2 bg-white p-4 rounded-xl">
        <div className="h-64 max-w-md mx-auto">
          <Doughnut data={doughnutData} options={doughnutOptions} />
        </div>
      </div>
    </div>
  );
};

export default Charts;
