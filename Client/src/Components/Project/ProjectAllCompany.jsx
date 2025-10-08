import React, { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../../Styles/Admin/Permission.css";
import { AppContext } from "../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import ModalCreateProject from "./ModalCreateProject";
import ModalHistoryProject from "./ModalHistoryProject";
import ProjectFilter from "./ProjectFilter";
import { toast } from "react-toastify";
import defaultImage from "../../assets/user/avatar/imageDefault.jpg";

import {
  faEye,
  faTrash,
  faUndo,
  faSortUp,
  faSortDown,
  faAngleLeft,
  faAngleRight,
  faClockRotateLeft,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";

// Định nghĩa trạng thái dự án
const projectStatuses = {
  0: "Chưa bắt đầu",
  1: "Đang tiến hành",
  2: "Đã hoàn thành",
  3: "Đang trì hoãn",
  4: "Chậm tiến độ",
};

// Hàm helper để lấy tên lớp CSS tương ứng với mã trạng thái
const getStatusClass = (status) => {
  switch (status) {
    case 0:
      return "status-not-started";
    case 1:
      return "status-in-progress";
    case 2:
      return "status-completed";
    case 3:
      return "status-on-hold";
    case 4:
      return "status-behind-schedule";
    default:
      return "";
  }
};

// Sử dụng lại danh sách loại dự án cố định
const FIXED_PROJECT_TYPES = [
  { value: "BIM", label: "BIM" },
  { value: "Cầu - Đường QT", label: "Cầu - Đường QT" },
  { value: "Cầu - Đường VN", label: "Cầu - Đường VN" },
  { value: "Xây dựng - Hạ tầng", label: "Xây dựng - Hạ tầng" },
  { value: "Kiến trúc - Quy hoạch", label: "Kiến trúc - Quy hoạch" },
  { value: "Kinh doanh", label: "Kinh doanh" },
  { value: "Nội bộ", label: "Nội bộ" },
  { value: "Khác", label: "Khác" },
];

function ProjectAllCompany() {
  const navigate = useNavigate();
  const { API_BACK, accessToken } = useContext(AppContext);
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({
    searchName: "",
    sortBy: "createdAt",
    sortDir: "desc",
    startDate: "",
    endDate: "",
    type: "", // THÊM STATE MỚI CHO BỘ LỌC THEO LOẠI DỰ ÁN
    companyName: "",
  });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [modalHistoryOpen, setModalHistoryOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;
  const [expandedProjectManagers, setExpandedProjectManagers] = useState(null);
  const [tempSearchName, setTempSearchName] = useState("");
  const [companies, setCompanies] = useState([]);

  const handleSearchClick = () => {
    setFilters((prev) => ({
      ...prev,
      searchName: tempSearchName,
    }));
    setCurrentPage(1);
  };

  const handleToggleExpand = (projectId) => {
    setExpandedProjectManagers((prevId) =>
      prevId === projectId ? null : projectId
    );
  };

  const fetchProjects = async () => {
    try {
      // Lọc các giá trị rỗng hoặc không xác định trước khi gửi
      const apiParams = {
        searchName: filters.searchName,
        type: filters.type,
        companyName: filters.companyName,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        page: currentPage - 1,
        size: pageSize,
      };

      const cleanedParams = Object.fromEntries(
        Object.entries(apiParams).filter(([_, v]) => v)
      );

      const response = await axios.get(`${API_BACK}/projects`, {
        params: cleanedParams,
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = response.data?.data;
      setProjects(data?.data?.[0]?.projects || []);
      setTotalPages(data?.totalPages || 1);
    } catch (error) {
      console.error("Lỗi khi tải danh sách tất cả dự án công ty:", error);
      const errorMessage =
        error?.response?.data?.message || "Lỗi khi tải danh sách dự án.";
      toast.error(errorMessage);
    }
  };

  const fetchCompanies = async () => {
    try {
      const res = await axios.get(`${API_BACK}/companies`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        setCompanies(res.data.data.companies || []);
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách công ty:", error);
    }
  };

  useEffect(() => {
    if (accessToken) {
      fetchCompanies();
      fetchProjects();
    }
  }, [accessToken, filters, currentPage]);

  const formatDate = (rawDate) => {
    if (!rawDate) return "—";
    if (Array.isArray(rawDate) && rawDate.length === 3) {
      const [year, month, day] = rawDate;
      const date = new Date(year, month - 1, day);
      if (isNaN(date.getTime())) return "—";
      const formattedDay = String(date.getDate()).padStart(2, "0");
      const formattedMonth = String(date.getMonth() + 1).padStart(2, "0");
      const formattedYear = date.getFullYear();
      return `${formattedDay}/${formattedMonth}/${formattedYear}`;
    }
    const date = new Date(rawDate);
    if (isNaN(date.getTime())) return "—";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const toggleSort = (field) => {
    const newSortDir =
      filters.sortBy === field && filters.sortDir === "asc" ? "desc" : "asc";
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortDir: newSortDir,
    }));
    setCurrentPage(1);
  };

  const renderSortIcon = (field) => {
    if (filters.sortBy === field) {
      return filters.sortDir === "asc" ? (
        <FontAwesomeIcon icon={faSortUp} />
      ) : (
        <FontAwesomeIcon icon={faSortDown} />
      );
    }
    return <FontAwesomeIcon icon={faSortUp} style={{ opacity: 0.3 }} />;
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Bạn có chắc muốn xóa dự án này?");
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BACK}/projects/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      fetchProjects();
      toast.success("Xóa dự án thành công!");
    } catch (err) {
      console.error("Lỗi khi xóa dự án:", err);
      const errorMessage = err?.response?.data?.message || "Xóa thất bại!";
      toast.error(errorMessage);
    }
  };

  const handleRestore = async (id) => {
    const confirmed = window.confirm("Bạn có muốn khôi phục dự án này?");
    if (!confirmed) return;

    try {
      await axios.put(`${API_BACK}/projects/restore/${id}`, null, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      fetchProjects();
      toast.success("Khôi phục dự án thành công!");
    } catch (err) {
      console.error("Lỗi khi khôi phục dự án:", err);
      const errorMessage =
        err?.response?.data?.message || "Khôi phục thất bại!";
      toast.error(errorMessage);
    }
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  return (
    <>
      <div className="base-container project-section">
        <div className="base-header" style={{ marginTop: "16px" }}>
          <div className="base-actions">
            <button
              className="btn btn-primary"
              style={{ height: "40px" }}
              onClick={() => setCreateModalOpen(true)}
            >
              + Tạo dự án
            </button>
            <div
              className="search-container_header"
              style={{ maxWidth: "300px" }}
            >
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm dự án..."
                value={tempSearchName}
                onChange={(e) => setTempSearchName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearchClick();
                  }
                }}
              />
              <button
                className="btn btn-primary"
                style={{ width: "50px", height: "40px", marginRight: "0px" }}
                onClick={handleSearchClick}
              >
                <FontAwesomeIcon icon={faSearch} />
              </button>
            </div>
            {/* Lọc theo Loại dự án */}
            <select
              name="type"
              value={filters.type}
              onChange={handleFilterChange}
              className="form-control"
              style={{ width: "200px" }}
            >
              <option value="">Tất cả loại dự án</option>
              {FIXED_PROJECT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {/* Lọc theo Công ty */}
            <select
              name="companyName"
              value={filters.companyName}
              onChange={handleFilterChange}
              className="form-control"
              style={{ width: "200px" }}
            >
              <option value="">Tất cả công ty</option>
              {companies.map((company) => (
                <option key={company.id} value={company.name}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table-custom">
            <thead>
              <tr>
                <th>STT</th>
                <th
                  className="sortable-header"
                  onClick={() => toggleSort("name")}
                >
                  Tên dự án {renderSortIcon("name")}
                </th>
                <th
                  className="sortable-header"
                  onClick={() => toggleSort("code")}
                >
                  Mã {renderSortIcon("code")}
                </th>
                <th>Bộ phận</th>
                <th style={{ minWidth: "150px" }}>Công ty</th>
                <th
                  className="sortable-header"
                  onClick={() => toggleSort("status")}
                >
                  Trạng thái {renderSortIcon("status")}
                </th>
                <th>T.độ</th>
                <th>Quản lý</th>
                <th
                  className="sortable-header"
                  onClick={() => toggleSort("startDate")}
                >
                  Bắt đầu {renderSortIcon("startDate")}
                </th>
                <th>Kết thúc</th>
              </tr>
            </thead>
            <tbody>
              {projects.length > 0 ? (
                projects.map((project, index) => (
                  <tr
                    key={project.id}
                    className={project.isDeleted ? "deleted-role" : ""}
                  >
                    <td>{(currentPage - 1) * pageSize + index + 1}</td>
                    <td>{project.name}</td>
                    <td>{project.code}</td>
                    <td>{project.departmentName?.name || "—"}</td>
                    <td>{project.companyName || "—"}</td>
                    <td>
                      <span
                        className={`status-tag ${getStatusClass(
                          project.status
                        )}`}
                      >
                        {projectStatuses[project.status] || "—"}
                      </span>
                    </td>
                    <td style={{ minWidth: "120px", textAlign: "center" }}>
                      <div className="progress-bar-container">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${project.completionPercentage}%` }}
                        ></div>
                        <span className="progress-bar-text">
                          {project.completionPercentage}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {project.projectManagers &&
                      project.projectManagers.length > 0 ? (
                        expandedProjectManagers === project.id ? (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "8px",
                            }}
                          >
                            {project.projectManagers.map((manager, idx) => (
                              <div
                                key={idx}
                                onClick={() => handleToggleExpand(project.id)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "8px",
                                  padding: "4px 8px",
                                  backgroundColor: "#f1f3f5",
                                  borderRadius: "4px",
                                  border: "1px solid #dee2e6",
                                  cursor: "pointer",
                                }}
                              >
                                <img
                                  src={manager.avatarUrl || defaultImage}
                                  alt={manager.fullName}
                                  style={{
                                    width: "24px",
                                    height: "24px",
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                  }}
                                />
                                <span>{manager.fullName}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              cursor: "pointer",
                            }}
                            onClick={() => handleToggleExpand(project.id)}
                          >
                            {project.projectManagers.map((manager, idx) => (
                              <div
                                key={idx}
                                style={{
                                  display: "flex",
                                  position: "relative",
                                  zIndex: project.projectManagers.length - idx,
                                  marginLeft: idx > 0 ? "-8px" : "0",
                                }}
                              >
                                <img
                                  src={manager.avatarUrl || defaultImage}
                                  alt={manager.fullName}
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "50%",
                                    border: "2px solid white",
                                    objectFit: "cover",
                                    cursor: "pointer",
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{formatDate(project.startDate)}</td>
                    <td>{formatDate(project.endDate)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="11" className="text-center">
                    Không có dự án nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="employees-pagination">
            <button
              className="btn-pagination"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              <FontAwesomeIcon icon={faAngleLeft} />
            </button>

            {[...Array(totalPages)].map((_, i) => {
              const page = i + 1;
              return (
                <button
                  key={page}
                  className={`btn-pagination ${
                    currentPage === page ? "active" : ""
                  }`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              );
            })}

            <button
              className="btn-pagination"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
          </div>
        )}
      </div>
      <ModalCreateProject
        show={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSave={() => {
          fetchProjects();
          setCreateModalOpen(false);
        }}
      />

      <ModalHistoryProject
        id={selectedProjectId}
        show={modalHistoryOpen}
        onClose={() => setModalHistoryOpen(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
    </>
  );
}

export default ProjectAllCompany;
