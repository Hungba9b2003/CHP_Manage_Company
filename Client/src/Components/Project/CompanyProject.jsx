import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import "../../Styles/Admin/Permission.css";
import ModalHistoryProject from "./ModalHistoryProject";
import ModalCreateProject from "./ModalCreateProject";
import { AppContext } from "../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSortUp,
  faSortDown,
  faAngleLeft,
  faAngleRight,
  faClockRotateLeft,
  faTrash,
  faUndo,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import defaultImage from "../../assets/user/avatar/imageDefault.jpg";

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

function CompanyProject() {
  const { API_BACK, accessToken, userInfor, currentPermission } =
    useContext(AppContext);
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  // Sử dụng 2 state: 1 cho input và 1 cho việc fetch data
  const [tempSearchTerm, setTempSearchTerm] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [modalHistoryOpen, setModalHistoryOpen] = useState(false);

  const pageSize = 10;
  const [expandedProjectId, setExpandedProjectId] = useState(null);

  const handleSearchClick = () => {
    setSearchTerm(tempSearchTerm);
    setCurrentPage(1); // Reset lại trang khi tìm kiếm mới
  };

  const handleToggleExpand = (projectId) => {
    setExpandedProjectId((prevId) => (prevId === projectId ? null : projectId));
  };

  const fetchCompanies = async () => {
    try {
      const res = await axios.get(`${API_BACK}/companies`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data?.success) {
        setCompanies(res.data.data.companies || []);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách công ty:", err);
      const errorMessage =
        err?.response?.data?.message || "Lỗi khi tải danh sách công ty.";
      toast.error(errorMessage);
    }
  };

  const fetchProjects = async () => {
    if (!selectedCompanyId) return;
    try {
      const res = await axios.get(
        `${API_BACK}/projects/by-company/${selectedCompanyId}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: {
            searchName: searchTerm,
            sortBy,
            sortDir,
            page: currentPage - 1,
            size: pageSize,
          },
        }
      );

      const rawData = res.data?.data;
      const projectList = rawData?.data?.[0]?.projects || [];

      setProjects(projectList);
      setTotalPages(rawData?.totalPages || 1);
    } catch (err) {
      console.error("Lỗi khi tải danh sách dự án công ty:", err);
      const errorMessage =
        err?.response?.data?.message || "Lỗi khi tải danh sách dự án.";
      toast.error(errorMessage);
    }
  };

  useEffect(() => {
    if (accessToken) {
      fetchCompanies();
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken && selectedCompanyId) {
      fetchProjects();
    }
  }, [
    accessToken,
    selectedCompanyId,
    searchTerm,
    sortBy,
    sortDir,
    currentPage,
  ]);

  const formatDate = (rawDate) => {
    if (!rawDate) return "—";
    const date = new Date(rawDate);
    if (isNaN(date.getTime())) return "—";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (field) => {
    if (sortBy === field) {
      return sortDir === "asc" ? (
        <FontAwesomeIcon icon={faSortUp} />
      ) : (
        <FontAwesomeIcon icon={faSortDown} />
      );
    }
    return <FontAwesomeIcon icon={faSortUp} style={{ opacity: 0.3 }} />;
  };
  const handleDelete = async (id) => {
    const confirm = window.confirm("Bạn có chắc chắn muốn xóa dự án này?");
    if (!confirm) return;
    try {
      await axios.delete(`${API_BACK}/projects/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      toast.success("Xóa dự án thành công!");
      fetchProjects();
    } catch (err) {
      const errorMessage = err?.response?.data?.message || "Xóa thất bại!";
      toast.error(errorMessage);
      console.error("Lỗi khi xóa:", err);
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
    } catch (err) {
      console.error("Lỗi khi khôi phục dự án:", err);
      const errorMessage =
        err?.response?.data?.message || "Khôi phục thất bại!";
      toast.error(errorMessage);
    }
  };

  return (
    <div className="base-container">
      <div className="base-header" style={{ marginTop: "16px" }}>
        <div className="permission-header-left">
          <h2 className="permission-title" style={{ marginBottom: "6px" }}>
            Dự án theo công ty
          </h2>

          <select
            className="form-control"
            value={selectedCompanyId}
            onChange={(e) => {
              setSelectedCompanyId(e.target.value);
              setCurrentPage(1);
            }}
            style={{
              maxWidth: "300px",
              width: "100%",
              marginBottom: "10px",
            }}
          >
            <option value="" disabled>
              -- Chọn công ty --
            </option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="permission-actions">
          <button
            className="btn btn-primary"
            style={{ height: "40px" }}
            onClick={() => setCreateModalOpen(true)}
          >
            + Tạo dự án
          </button>
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm kiếm theo tên"
              value={tempSearchTerm}
              onChange={(e) => setTempSearchTerm(e.target.value)}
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
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th>STT</th>
              <th onClick={() => toggleSort("name")}>
                Tên dự án {renderSortIcon("name")}
              </th>
              <th onClick={() => toggleSort("code")}>
                Mã {renderSortIcon("code")}
              </th>
              <th>Bộ phận</th>
              <th onClick={() => toggleSort("status")}>Trạng thái</th>
              <th>Tiến độ</th>
              <th>Quản lý</th>
              <th onClick={() => toggleSort("startDate")}>
                Bắt đầu {renderSortIcon("startDate")}
              </th>
              <th>Kết thúc</th>
              <th style={{ textAlign: "center" }}>Hành động</th>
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
                  <td style={{ minWidth: "100px" }}>{project.code}</td>
                  <td>{project.departmentName?.name || "—"}</td>
                  <td>
                    <span
                      className={`status-tag ${getStatusClass(project.status)}`}
                    >
                      {projectStatuses[project.status] || "—"}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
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
                  <td style={{ minWidth: "120px" }}>
                    {project.projectManagers?.length > 0 ? (
                      expandedProjectId === project.id ? (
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
                              onClick={() => handleToggleExpand(project.id)}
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
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      )
                    ) : (
                      <span>—</span>
                    )}
                  </td>
                  <td>{formatDate(project.startDate)}</td>
                  <td>{formatDate(project.endDate)}</td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {!project.isDeleted ? (
                        <>
                          <button
                            className="btn btn-primary"
                            onClick={() => {
                              navigate(`/project/overview/${project.id}`);
                            }}
                          >
                            <FontAwesomeIcon icon={faEye} /> Xem
                          </button>
                          <button
                            className="btn btn-secondary"
                            onClick={() => {
                              setSelectedProjectId(project.id);
                              setModalHistoryOpen(true);
                            }}
                          >
                            <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                          </button>
                          {project.projectManagers?.some(
                            (manager) => manager.userId === userInfor?.userId
                          ) && (
                            <button
                              className="btn btn-danger"
                              onClick={() => handleDelete(project.id)}
                            >
                              <FontAwesomeIcon icon={faTrash} /> Xóa
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <button
                            className="btn btn-secondary"
                            onClick={() => {
                              setSelectedProjectId(project.id);
                              setModalHistoryOpen(true);
                            }}
                          >
                            <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                          </button>
                          {(userInfor?.roles?.find(
                            (role) => role.roleName === "Quản Trị Viên"
                          ) ||
                            currentPermission?.PROJECT?.canUpdate) && (
                            <button
                              className="btn btn-success"
                              onClick={() => handleRestore(project.id)}
                              style={{ color: "green", marginLeft: "10px" }}
                            >
                              <FontAwesomeIcon icon={faUndo} /> Khôi phục
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" className="text-center">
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

      <ModalHistoryProject
        id={selectedProjectId}
        show={modalHistoryOpen}
        onClose={() => setModalHistoryOpen(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />

      <ModalCreateProject
        show={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        defaultCompanyId={selectedCompanyId}
        onAddSuccess={() => {
          setCreateModalOpen(false);
          fetchProjects();
        }}
      />
    </div>
  );
}

export default CompanyProject;
