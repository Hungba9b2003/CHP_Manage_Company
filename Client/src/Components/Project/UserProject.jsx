// src/Components/Project/UserProject.jsx
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import "../../Styles/Admin/Permission.css";
import ModalHistoryProject from "./ModalHistoryProject";
import ModalCreateProject from "./ModalCreateProject";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useParams, useNavigate } from "react-router-dom";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faAngleLeft,
  faAngleRight,
  faSortUp,
  faSortDown,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import { AppContext } from "../../Context/AppContext";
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

const UserProject = () => {
  const {
    API_BACK,
    accessToken,
    userInfor,
    userInforById,
    userIdSelected,
    setUserIdSelected,
  } = useContext(AppContext);
  const { userId } = useParams();
  const uidNow = userId ?? userInfor?.userId;
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  // Sử dụng 2 state: 1 cho input và 1 cho việc fetch data
  const [tempSearchTerm, setTempSearchTerm] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [modalHistoryOpen, setModalHistoryOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const pageSize = 10;
  const [expandedProjectId, setExpandedProjectId] = useState(null);

  const handleSearchClick = () => {
    setSearchTerm(tempSearchTerm);
    setCurrentPage(1); // Reset lại trang khi tìm kiếm mới
  };

  const handleToggleExpand = (projectId) => {
    setExpandedProjectId((prevId) => (prevId === projectId ? null : projectId));
  };

  const fetchProjects = async () => {
    try {
      const res = await axios.get(`${API_BACK}/projects/by-current-user`, {
        params: {
          searchName: searchTerm,
          sortBy,
          sortDir,
          page: currentPage - 1,
          size: pageSize,
        },
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = res.data?.data;
      const rawList = data?.data?.[0]?.projects || [];
      setProjects(rawList);
      setTotalPages(data?.totalPages || 1);
    } catch (err) {
      console.error("Lỗi khi tải danh sách dự án người dùng:", err);
      const errorMessage =
        err?.response?.data?.message || "Lỗi khi tải danh sách dự án.";
      toast.error(errorMessage);
    }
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

  useEffect(() => {
    if (accessToken && uidNow) {
      fetchProjects();
    }
  }, [accessToken, uidNow, searchTerm, sortBy, sortDir, currentPage]);

  useEffect(() => {
    if (userId !== userIdSelected) {
      setUserIdSelected(userId);
    }
  }, [userId]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  const formatDate = (rawDate) => {
    if (!rawDate) return "—";
    const date = new Date(rawDate);
    if (isNaN(date.getTime())) return "—";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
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

  return (
    <div className="base-container project-section">
      <div className="base-header" style={{ marginTop: "16px" }}>
        <div style={{ display: "flex", alignItems: "left" }}>
          <h2 className="base-title">
            Dự án của:{" "}
            {userId && userInforById
              ? userInforById.firstName || userInforById.lastName
                ? `${userInforById.firstName || ""} ${
                    userInforById.lastName || ""
                  }`.trim()
                : "Người dùng chưa có tên"
              : userInfor && userInfor.userInfo
              ? userInfor.userInfo.firstName || userInfor.userInfo.lastName
                ? `${userInfor.userInfo.firstName || ""} ${
                    userInfor.userInfo.lastName || ""
                  }`.trim()
                : "Người dùng chưa có tên"
              : "Đang tải..."}
          </h2>
        </div>
        <div className="base-actions">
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
              placeholder="Tìm kiếm dự án"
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
              <th style={{ minWidth: "150px" }}>Công ty</th>
              <th onClick={() => toggleSort("status")}>Trạng thái</th>
              <th>Tiến độ</th>
              <th>Quản lý</th>
              <th onClick={() => toggleSort("startDate")}>
                Bắt đầu {renderSortIcon("startDate")}
              </th>
              <th>Kết thúc</th>
              <th style={{ textAlign: "center", minWidth: "320px" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {projects.length > 0 ? (
              projects.map((p, i) => (
                <tr key={p.id}>
                  <td>{(currentPage - 1) * pageSize + i + 1}</td>
                  <td>{p.name}</td>
                  <td>{p.code}</td>
                  <td>{p.departmentName?.name || "—"}</td>
                  <td>{p.companyName || "—"}</td>
                  <td>
                    <span className={`status-tag ${getStatusClass(p.status)}`}>
                      {projectStatuses[p.status] || "—"}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <div className="progress-bar-container">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${p.completionPercentage}%` }}
                      ></div>
                      <span className="progress-bar-text">
                        {p.completionPercentage}%
                      </span>
                    </div>
                  </td>
                  <td style={{ minWidth: "120px" }}>
                    {p.projectManagers?.length > 0 ? (
                      expandedProjectId === p.id ? (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                          }}
                        >
                          {p.projectManagers.map((manager, idx) => (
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
                              }}
                              onClick={() => handleToggleExpand(p.id)}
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
                          onClick={() => handleToggleExpand(p.id)}
                        >
                          {p.projectManagers.map((manager, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: "flex",
                                position: "relative",
                                zIndex: p.projectManagers.length - idx,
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
                  <td>{formatDate(p.startDate)}</td>
                  <td>{formatDate(p.endDate)}</td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        navigate(`/project/overview/${p.id}`);
                      }}
                    >
                      <FontAwesomeIcon icon={faEye} /> Xem
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setModalHistoryOpen(true);
                      }}
                    >
                      <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                    </button>
                    {p.projectManagers?.some(
                      (manager) => manager.userId === uidNow
                    ) && (
                      <button
                        className="btn btn-danger"
                        onClick={() => handleDelete(p.id)}
                      >
                        <FontAwesomeIcon icon={faTrash} /> Xóa
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="11" style={{ textAlign: "center" }}>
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
        onAddSuccess={() => {
          setCreateModalOpen(false);
          fetchProjects();
        }}
      />
    </div>
  );
};

export default UserProject;
