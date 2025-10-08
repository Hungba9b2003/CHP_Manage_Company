import React, {
  useEffect,
  useState,
  useContext,
  useCallback,
  useMemo,
} from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { useParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSearch,
  faAngleLeft,
  faAngleRight,
  faAngleDoubleLeft,
  faAngleDoubleRight,
  faExclamationTriangle,
} from "@fortawesome/free-solid-svg-icons";
import TaskDetail from "../../Project/DetailProject/Task/TaskDetail";
import { toast } from "react-toastify";

// Tái sử dụng các helper functions từ TaskList
const statusOptions = [
  { id: 0, name: "Đã giao", bgColor: "#E6F7FF", textColor: "#096DD9" },
  { id: 1, name: "Đang tiến hành", bgColor: "#FFE58F", textColor: "#D48806" },
  { id: 2, name: "Đã hoàn thành", bgColor: "#D9F7BE", textColor: "#389E0D" },
  { id: 3, name: "Đang trì hoãn", bgColor: "#FFF1B8", textColor: "#D46B08" },
  { id: 4, name: "Chậm tiến độ", bgColor: "#FFD6E7", textColor: "#CF1322" },
  { id: 5, name: "Đang chờ duyệt", bgColor: "#FFF1B8", textColor: "#D46B08" },
];
const taskRoles = [
  { id: 1, name: "Người phụ trách" },
  { id: 0, name: "Người phê duyệt" },
  { id: 2, name: "Người giao" },
  { id: 3, name: "Người liên quan" },
];
const formatDate = ([year, month, day]) => {
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  return `${dd}/${mm}/${year}`;
};

const isOverdue = (deadline, status) => {
  if (!deadline || status === "Đã hoàn thành") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = deadline;
  const deadlineDate = new Date(year, month - 1, day);
  return deadlineDate < today;
};

// Component chính
export default function TaskList() {
  const { API_BACK, accessToken, userInfor, currentPermission } =
    useContext(AppContext);
  const { userId } = useParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(0);

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchTasks = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const isMyTasks = !userId;
      const apiEndpoint = isMyTasks
        ? `${API_BACK}/tasks/userTasks` // New API for my tasks
        : `${API_BACK}/tasks/userTasks/${userId}`; // Existing API for user's tasks

      const response = await axios.get(apiEndpoint, {
        params: {
          page: currentPage - 1,
          size: itemsPerPage,
          taskRole: selectedRole,
          keyword: searchTerm,
        },
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.data.success) {
        setTasks(response.data.data.data || []);
        setTotalPages(response.data.data.totalPages || 1);
      } else {
        setError(response.data.message || "Không thể tải danh sách công việc.");
        setTasks([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải công việc:", err);
      setError(err.response?.data?.message || "Lỗi kết nối khi tải công việc.");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [
    accessToken,
    currentPage,
    selectedRole,
    searchTerm,
    userId,
    API_BACK,
    itemsPerPage,
  ]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const getPaginationPages = (current, total, maxVisible = 5) => {
    const pages = [];
    const sidePages = Math.floor((maxVisible - 1) / 2);
    let startPage, endPage;

    if (total <= maxVisible) {
      startPage = 1;
      endPage = total;
    } else if (current <= sidePages + 1) {
      startPage = 1;
      endPage = maxVisible;
    } else if (current + sidePages >= total) {
      startPage = total - maxVisible + 1;
      endPage = total;
    } else {
      startPage = current - sidePages;
      endPage = current + sidePages;
    }

    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < total) {
      if (endPage < total - 1) pages.push("...");
      pages.push(total);
    }
    return pages;
  };

  const handleSelectTask = (taskId) => {
    setSelectedTaskId(taskId);
    setShowDetailModal(true);
  };

  // New function to handle search and filter changes
  const handleFilterChange = (setter, value) => {
    setter(value);
    setCurrentPage(1); // Reset to page 1 on filter/search change
  };

  if (loading) {
    return (
      <div className="my-tasks-container">
        <div className="spinner-container">
          <div className="spinner"></div>
          <p>Đang tải danh sách công việc...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-tasks-container error-message-box">
        <FontAwesomeIcon icon={faExclamationTriangle} className="error-icon" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div className="base-header">
        <div
          className="base-actions"
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
          }}
        >
          {/* Bộ lọc theo vai trò */}
          <div
            className="filter-role-container"
            style={{ display: "flex", alignItems: "center", gap: "5px" }}
          >
            <label htmlFor="role-select" style={{ whiteSpace: "nowrap" }}>
              Vai trò:
            </label>
            <select
              id="role-select"
              className="form-select"
              value={selectedRole !== null ? selectedRole : ""}
              onChange={(e) =>
                handleFilterChange(
                  setSelectedRole,
                  e.target.value === "" ? null : Number(e.target.value)
                )
              }
              style={{ height: "40px" }}
            >
              {taskRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          {/* Ô tìm kiếm từ khóa */}
          <div className="search-container_header">
            <input
              type="text"
              className="search-container_header_input"
              placeholder="Tìm theo tên công việc, dự án..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setCurrentPage(1); // Reset page to 1 on search
                  fetchTasks();
                }
              }}
            />
            <button
              className="btn btn-primary"
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={() => {
                setCurrentPage(1); // Reset page to 1 on search
                fetchTasks();
              }}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>
        </div>
      </div>
      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th style={{ minWidth: "40px" }}>STT</th>
              <th style={{ minWidth: "150px" }}>Dự án</th>
              <th style={{ minWidth: "200px" }}>Tên công việc</th>
              <th style={{ minWidth: "150px" }}>Ngày kết thúc</th>
              <th style={{ minWidth: "100px" }}>Trạng thái</th>
              <th style={{ minWidth: "230px", textAlign: "center" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task, index) => {
              let status = statusOptions.find((s) => s.name === task.status);
              if (task.requestStatus === "Đang chờ duyệt") {
                status = statusOptions.find((s) => s.name === "Đang chờ duyệt");
              }
              const overdue = isOverdue(task.deadline, task.status);
              return (
                <tr key={task.id}>
                  <td>{(currentPage - 1) * itemsPerPage + index + 1}</td>
                  <td>{task.projectName}</td>
                  <td>{task.title}</td>
                  <td>
                    {task.deadline ? formatDate(task.deadline) : "Chưa có"}
                  </td>
                  <td>
                    {status && (
                      <span
                        style={{
                          backgroundColor: status.bgColor,
                          color: status.textColor,
                          padding: "5px 10px",
                        }}
                      >
                        {status.name}
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      className="btn btn-sm btn-primary"
                      style={{ height: "40px" }}
                      onClick={() => {
                        handleSelectTask(task.id);
                        setSelectedProjectId(task.projectId);
                      }}
                    >
                      <FontAwesomeIcon icon={faEye} /> Xem chi tiết
                    </button>
                    <button
                      className="btn btn-sm btn-secondary"
                      style={{ height: "40px" }}
                      onClick={() =>
                        navigate(`/project/tasks/${task.projectId}`)
                      }
                    >
                      <FontAwesomeIcon icon={faEye} /> Xem dự án
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tasks.length === 0 && (
          <div className="modal-content" style={{ width: "100%" }}>
            <div
              className="spinner-container"
              style={{ padding: "50px", textAlign: "center" }}
            >
              <p>Không có công việc nào.</p>
            </div>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="my-tasks-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(1)}
          >
            <FontAwesomeIcon icon={faAngleDoubleLeft} />
          </button>
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(currentPage - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {getPaginationPages(currentPage, totalPages).map((page, index) => (
            <React.Fragment key={index}>
              {page === "..." ? (
                <span className="pagination-ellipsis">...</span>
              ) : (
                <button
                  className={`btn-pagination ${
                    currentPage === page ? "active" : ""
                  }`}
                  onClick={() => changePage(page)}
                >
                  {page}
                </button>
              )}
            </React.Fragment>
          ))}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(currentPage + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(totalPages)}
          >
            <FontAwesomeIcon icon={faAngleDoubleRight} />
          </button>
        </div>
      )}

      {showDetailModal && (
        <TaskDetail
          taskId={selectedTaskId}
          showModal={showDetailModal}
          onlyView={1}
          role={3}
          projectId={selectedProjectId}
          onClose={() => setShowDetailModal(false)}
        />
      )}
    </div>
  );
}
