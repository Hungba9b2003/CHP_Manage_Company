import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AppContext } from "../Context/AppContext";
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
import { useNavigate } from "react-router-dom";

import "./../Styles/Dashboard.css"; // Reuse dashboard styles for consistency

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

// ===================================
// Component con: MySummaryWidget
// (Không thay đổi)
// ===================================
const MySummaryWidget = ({ data }) => {
  return (
    <div className="summary-widget">
      <div className="summary-cards">
        <div className="card">
          <h4>{data?.activeTasks || 0}</h4>
          <p>Công Việc Đang Hoạt Động</p>
        </div>
        <div className="card">
          <h4>{data?.myPendingRequests || 0}</h4>
          <p>Yêu Cầu Chờ Duyệt</p>
        </div>
        <div className="card">
          <h4>{data?.unreadNotifications || 0}</h4>
          <p>Thông Báo Chưa Đọc</p>
        </div>
        <div className="card">
          <h4>{data?.unverifiedItems || 0}</h4>
          <p>Mục Chưa Xác Minh</p>
        </div>
      </div>
    </div>
  );
};

// ===================================
// Component con: TaskStatusChartWidget
// ĐÃ SỬA: Chuyển sang Chart.js
// ===================================
const TaskStatusChartWidget = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="chart-widget">
        <p>Không có dữ liệu công việc.</p>
      </div>
    );
  }

  // Chuẩn bị dữ liệu cho Chart.js Pie Chart
  const statusData = {
    labels: data.map((item) => item.label),
    datasets: [
      {
        data: data.map((item) => item.value),
        backgroundColor: ["#4C9AFF", "#FFAB00", "#36B37E", "#DE350B"],
        borderColor: "#FFFFFF",
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom", labels: { padding: 20, boxWidth: 15 } },
      title: {
        display: true,
        text: "Phân bổ công việc",
        padding: { bottom: 20 },
        font: { size: 18 },
        color: "#172b4d",
      },
    },
  };

  return (
    <div className="chart-widget">
      <div style={{ height: "400px" }}>
        <Pie data={statusData} options={chartOptions} />
      </div>
    </div>
  );
};

// ===================================
// Component con: ProjectProgressWidget
// (Không thay đổi)
// ===================================
const ProjectProgressWidget = ({ data }) => {
  const navigate = useNavigate();
  if (!data || data.length === 0) {
    return (
      <div className="project-widget">
        <p>Không có dữ liệu dự án.</p>
      </div>
    );
  }
  return (
    <div className="project-widget">
      <h3>Tiến Độ Dự Án</h3>
      <div className="project-list">
        {data.map((project) => (
          <>
            <div key={project.projectId} className="project-item">
              <div className="project-header">
                <div>
                  <h4>{project.projectName}</h4>
                  <p>Mã: {project.projectCode}</p>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() =>
                    navigate(`/project/overview/${project.projectId}`)
                  }
                >
                  Xem
                </button>
              </div>
              <div className="progress-bar-container">
                <div
                  className="progress-bar"
                  style={{ width: `${project.completionPercentage}%` }}
                ></div>
              </div>
              <p>
                {project.completionPercentage}% hoàn thành ({project.status})
              </p>
            </div>
          </>
        ))}
      </div>
    </div>
  );
};

// ===================================
// Component chính: Homepage
// ===================================
export default function Homepage() {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [summaryData, setSummaryData] = useState(null);
  const [taskChartData, setTaskChartData] = useState([]);
  const [projectProgressData, setProjectProgressData] = useState([]);

  useEffect(() => {
    if (!accessToken) return;

    const fetchAllDashboardData = async () => {
      try {
        const [summaryRes, taskChartRes, projectProgressRes] =
          await Promise.all([
            axios.get(`${API_BACK}/api/dashboard/widget/my-summary`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            }),
            axios.get(`${API_BACK}/api/dashboard/widget/task-status-chart`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            }),
            axios.get(`${API_BACK}/api/dashboard/widget/project-progress`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            }),
          ]);

        if (summaryRes.data.success) {
          setSummaryData(summaryRes.data.data);
        }
        if (taskChartRes.data.success) {
          setTaskChartData(taskChartRes.data.data.series);
        }
        if (projectProgressRes.data.success) {
          setProjectProgressData(projectProgressRes.data.data.projects);
        }
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu dashboard:", error);
        toast.error("Không thể tải dữ liệu dashboard. Vui lòng thử lại.");
      } finally {
        setLoading(false);
      }
    };
    fetchAllDashboardData();
  }, [API_BACK, accessToken]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Đang tải dữ liệu dashboard...</p>
      </div>
    );
  }

  return (
    <div className="homepage-dashboard">
      <h1 className="main-title">Tổng quan của tôi</h1>
      <MySummaryWidget data={summaryData} />
      <div className="dashboard-charts-container">
        <TaskStatusChartWidget data={taskChartData} />
        <ProjectProgressWidget data={projectProgressData} />
      </div>
    </div>
  );
}
