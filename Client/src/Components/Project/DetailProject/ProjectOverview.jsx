import React, { useState, useContext, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";
import { CheckCircle, List, Clock, AlertTriangle } from "lucide-react";
import { AppContext } from "./../../../Context/AppContext";
import axios from "axios";

// Đăng ký các thành phần cần thiết của Chart.js
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
);

const SummaryProject = () => {
  const { projectId } = useParams();
  const [projectData, setProjectData] = useState(null);
  const navigate = useNavigate();
  const { API_BACK, accessToken } = useContext(AppContext);

  useEffect(() => {
    const fetchProjectSummary = async () => {
      if (!projectId || !accessToken) return;
      try {
        const response = await axios.get(
          `${API_BACK}/projects/${projectId}/projectOverview`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (response.data.success) {
          setProjectData(response.data.data);
        }
      } catch (error) {
        console.error("Lỗi khi tải tổng quan dự án", error);
      }
    };

    fetchProjectSummary();
  }, [projectId, API_BACK, accessToken]);

  // Component Card thống kê
  function StatCard({ title, value, icon }) {
    return (
      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "8px",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          height: "120px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            color: "#172b4d",
          }}
        >
          {icon}
          <h4 style={{ margin: "0", fontSize: "16px" }}>{title}</h4>
        </div>
        <p
          style={{
            fontSize: "32px",
            color: "#0052cc",
            fontWeight: "bold",
            margin: "10px 0 0 0",
          }}
        >
          {value}
        </p>
      </div>
    );
  }

  if (!projectData) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Đang tải...</p>
      </div>
    );
  }

  const { taskSummary, userContributions } = projectData;

  // Dữ liệu cho các card thống kê (đã dịch)
  const stats = [
    {
      title: "Công việc hoàn thành",
      value: taskSummary.completedTasks || 0,
      icon: <CheckCircle size={24} color="#36B37E" />,
    },
    {
      title: "Công việc đang tiến hành",
      value: taskSummary.inProgressTasks || 0,
      icon: <Clock size={24} color="#FFAB00" />,
    },
    {
      title: "Tổng số công việc",
      value: taskSummary.totalTasks || 0,
      icon: <List size={24} color="#0052cc" />,
    },
    {
      title: "Công việc quá hạn",
      value: taskSummary.overdueTasks || 0,
      icon: <AlertTriangle size={24} color="#DE350B" />,
    },
  ];

  // Dữ liệu cho biểu đồ tròn "Tổng quan trạng thái" (đã dịch)
  const statusData = {
    labels: ["Đã giao", "Đang tiến hành", "Hoàn thành", "Tạm hoãn", "Quá hạn"],
    datasets: [
      {
        label: "Trạng thái công việc",
        data: [
          taskSummary.assignedTasks,
          taskSummary.inProgressTasks,
          taskSummary.completedTasks,
          taskSummary.onHoldTasks,
          taskSummary.overdueTasks,
        ],
        backgroundColor: [
          "#4C9AFF",
          "#FFAB00",
          "#36B37E",
          "#6E778C",
          "#DE350B",
        ],
        borderColor: "#FFFFFF",
        borderWidth: 2,
      },
    ],
  };

  // Dữ liệu cho biểu đồ tròn "Khối lượng công việc"
  const workloadPieData = {
    labels: userContributions.map((user) => user.fullName || user.username),
    datasets: [
      {
        data: userContributions.map((user) => user.taskCount),
        backgroundColor: [
          "#0052CC",
          "#5243AA",
          "#00875A",
          "#DE350B",
          "#FF991F",
          "#2684FF",
          "#BF2600",
          "#FFC400",
          "#403294",
          "#0747A6",
        ],
        borderColor: "#FFFFFF",
        borderWidth: 2,
      },
    ],
  };

  // Dữ liệu cho biểu đồ cột "Phân bổ công việc" (đã dịch)
  const workloadBarData = {
    labels: userContributions.map((user) => user.fullName || user.username),
    datasets: [
      {
        label: "Số công việc được giao",
        data: userContributions.map((user) => user.taskCount),
        backgroundColor: "#0052cc",
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = (titleText) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom", labels: { padding: 20, boxWidth: 15 } },
      title: {
        display: true,
        text: titleText, // Tiêu đề tùy chỉnh
        padding: { bottom: 20 },
        font: { size: 18 },
        color: "#172b4d",
      },
    },
  });

  return (
    <div style={{ padding: "20px", background: "#f4f5f7", marginTop: "-16px" }}>
      {/* Cards thống kê */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "20px",
          marginBottom: "30px",
        }}
      >
        {stats.map((item, index) => (
          <StatCard key={index} {...item} />
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
          gap: "20px",
          marginBottom: "30px",
        }}
      >
        {/* Biểu đồ Tổng quan trạng thái */}
        <div
          style={{
            background: "white",
            padding: "20px",
            height: "280px",
            borderRadius: "8px",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
          }}
        >
          <div
            style={{ height: "250px", cursor: "pointer" }}
            onClick={() => navigate(`/project/${projectId}/workspace`)}
          >
            <Pie
              data={statusData}
              options={chartOptions("Tổng quan trạng thái")}
            />
          </div>
        </div>

        {/* Biểu đồ Khối lượng công việc */}
        <div
          style={{
            background: "white",
            padding: "20px",
            borderRadius: "8px",
            height: "280px",
            boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
          }}
        >
          <div style={{ height: "250px" }}>
            <Pie
              data={workloadPieData}
              options={chartOptions("Khối lượng công việc theo thành viên")}
            />
          </div>
        </div>
      </div>

      {/* Biểu đồ cột Phân bổ công việc */}
      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "8px",
          width: "50%",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.12)",
        }}
      >
        <h3
          style={{
            color: "#172b4d",
            marginBottom: "20px",
            textAlign: "center",
            fontSize: "18px",
          }}
        >
          Phân bổ khối lượng công việc
        </h3>
        <div style={{ height: "300px" }}>
          <Bar
            data={workloadBarData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }, // Đảm bảo trục y là số nguyên
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default SummaryProject;
