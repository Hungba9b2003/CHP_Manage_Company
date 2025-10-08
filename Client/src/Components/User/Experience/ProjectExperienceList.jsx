import React, { useEffect, useState, useContext, useCallback } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { useParams } from "react-router-dom";
import ModalAddProjectExperience from "./ModalAddProjectExperience";
import ModalProjectExperienceDetail from "./ModalProjectExperienceDetail";
import ModalProjectExperienceHistory from "./ModalProjectExperienceHistory";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faClockRotateLeft,
  faTrash,
  faAngleLeft,
  faAngleRight,
  faSortUp,
  faSortDown,
  faSearch, // THÊM MỚI
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify"; // THAY ĐỔI: Dùng toast
import "react-toastify/dist/ReactToastify.css";
import "./../../../Styles/Contract/Contract.css"; // Dùng chung style với Contract

const ProjectExperienceList = () => {
  const { userId } = useParams();
  const {
    API_BACK,
    accessToken,
    userInfor,
    userInforById,
    userIdSelected,
    setUserIdSelected,
    currentPermission,
    statusMap,
    fetchUnreadNotificationCount,
  } = useContext(AppContext);

  const [experiences, setExperiences] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);

  // State cho tìm kiếm
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  // State cho bộ lọc
  const [projectRole, setProjectRole] = useState(""); // THÊM MỚI: Filter theo vai trò

  // State cho sắp xếp
  const [sortBy, setSortBy] = useState("startDate");
  const [sortDir, setSortDir] = useState("desc");

  // State cho Modal và Loading
  const [isLoading, setIsLoading] = useState(true); // THÊM MỚI
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [modalAdd, setModalAdd] = useState(false);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [modalHistory, setModalHistory] = useState(false);
  // --- END: CẬP NHẬT STATE ---

  const uidNow = userId ?? userInfor?.userId;

  // Debounce cho ô tìm kiếm
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 1000); // Tự động tìm kiếm sau 1s
    return () => clearTimeout(handler);
  }, [searchTerm]);
  // useEffect chính để fetch dữ liệu khi có thay đổi
  useEffect(() => {
    if (!uidNow) return;
    if (uidNow === userInfor?.userId) {
      fetchMyExperienceList();
    } else {
      fetchExperienceList(uidNow);
    }
  }, [
    uidNow,
    currentPage,
    itemsPerPage, // THÊM MỚI: Thiếu dependency này
    debouncedSearchTerm,
    sortBy,
    sortDir,
    projectRole, // THÊM MỚI: Dependency cho filter
  ]);

  const fetchMyExperienceList = async (uid) => {
    setIsLoading(true); // Bắt đầu loading
    const params = {
      page: currentPage - 1,
      size: itemsPerPage,
      sortBy: sortBy,
      sortDir: sortDir,
      search: debouncedSearchTerm,
      role: projectRole, // THÊM MỚI: Gửi param filter
    };

    try {
      const res = await axios.get(
        `${API_BACK}/users/${uid}/project-participations/me`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: params,
        }
      );
      if (res.data.success) {
        setExperiences(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      }
    } catch (err) {
      console.error("Lỗi khi lấy danh sách kinh nghiệm dự án:", err);
      toast.error(err.response?.data?.message || "Lỗi khi lấy danh sách.");
    } finally {
      setIsLoading(false); // Kết thúc loading
    }
  };
  const fetchExperienceList = async (uid) => {
    setIsLoading(true); // Bắt đầu loading
    const params = {
      userId: uid,
      page: currentPage - 1,
      size: itemsPerPage,
      sortBy: sortBy,
      sortDir: sortDir,
      search: debouncedSearchTerm,
      role: projectRole, // THÊM MỚI: Gửi param filter
    };

    try {
      const res = await axios.get(
        `${API_BACK}/users/${uid}/project-participations`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: params,
        }
      );
      if (res.data.success) {
        setExperiences(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      }
    } catch (err) {
      console.error("Lỗi khi lấy danh sách kinh nghiệm dự án:", err);
      toast.error(err.response?.data?.message || "Lỗi khi lấy danh sách.");
    } finally {
      setIsLoading(false); // Kết thúc loading
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa kinh nghiệm dự án này?")) {
      try {
        await axios.delete(
          `${API_BACK}/users/${uidNow}/project-participations/${id}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        toast.success("Xóa thành công!"); // THAY ĐỔI: Dùng toast
        fetchExperienceList(uidNow);
      } catch (err) {
        console.error("Lỗi khi xóa kinh nghiệm dự án:", err);
        toast.error(err.response?.data?.message || "Có lỗi xảy ra khi xóa."); // THAY ĐỔI: Dùng toast
      }
    }
  };

  // --- CÁC HÀM TIỆN ÍCH ---
  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  function formatToDDMMYY(dateStr) {
    if (!dateStr) return "";
    if (Array.isArray(dateStr)) {
      const [year, month, day] = dateStr;
      return `${String(day).padStart(2, "0")}/${String(month).padStart(
        2,
        "0"
      )}/${year}`;
    }
    return "Không rõ";
  }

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

  // --- RENDER LOADING VÀ PERMISSION ---
  if (isLoading || !currentPermission) {
    // Bỏ `!currentPermission` để spinner hiện trước
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  if (
    !currentPermission?.PROJECT_PARTICIPATION?.canView &&
    uidNow !== userInfor?.userId
  ) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <h2>Bạn không có quyền xem danh sách này.</h2>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div
        className="base-header"
        style={{
          flexDirection: "column",
          alignItems: "flex-start",
          display: "flex",
        }}
      >
        <div style={{ display: "flex" }}>
          <h2 className="base-title">
            Danh sách kinh nghiệm dự án:{" "}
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
          {/* Nhóm trái */}
          <div className="actions-left">
            {(currentPermission?.PROJECT_PARTICIPATION?.canCreate ||
              uidNow === userInfor?.userId) && (
              <button
                className="btn btn-primary"
                style={{ height: "40px" }}
                onClick={() => setModalAdd(true)}
              >
                + Tạo kinh nghiệm dự án
              </button>
            )}
            {/* <div className="search-container_header">
              <FontAwesomeIcon icon={faSearch} className="filter-icon" />
              <input
                className="search-container_header_input"
                placeholder="Tìm theo tên dự án..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div> */}
          </div>

          {/* Nhóm phải - Các bộ lọc */}
          <div className="actions-right">
            {/* <label className="base-filter-group">
              Vai trò:
              <select value={projectRole} onChange={(e) => { setProjectRole(e.target.value); changePage(1); }}>
                <option value="">Tất cả vai trò</option>
                <option value="DEVELOPER">Developer</option>
                <option value="PROJECT_MANAGER">Project Manager</option>
                <option value="TESTER">Tester</option>
                <option value="LEADER">Leader</option>
              </select>
            </label> */}
            <label className="base-filter-group">
              Số mục mỗi trang:
              <select
                className="base-filter-group"
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  changePage(1);
                }}
              >
                <option value={5}>5 / trang</option>
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th>STT</th>
              <th
                style={{ minWidth: "200px" }}
                onClick={() => toggleSort("projectNameSnapshot")}
              >
                Tên dự án {renderSortIcon("projectNameSnapshot")}
              </th>
              <th
                style={{ minWidth: "150px" }}
                onClick={() => toggleSort("projectRole")}
              >
                Vai trò {renderSortIcon("projectRole")}
              </th>
              <th
                style={{ minWidth: "100px" }}
                onClick={() => toggleSort("startDate")}
              >
                Thời gian {renderSortIcon("startDate")}
              </th>
              <th style={{ minWidth: "100px" }}>Trạng thái</th>
              <th>Công nghệ sử dụng</th>
              <th style={{ minWidth: "300px", textAlign: "center" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {experiences.length > 0 ? (
              experiences.map((exp, index) => {
                const statusName =
                  statusMap[exp.verificationStatus] || statusMap.default;
                return (
                  <tr key={exp.id}>
                    <td>{indexOfFirstPage + index + 1}</td>
                    <td>{exp.projectNameSnapshot}</td>
                    <td>{exp.projectRole}</td>
                    <td>
                      {formatToDDMMYY(exp.startDate)}{" "}
                      {exp.endDate
                        ? `→ ${formatToDDMMYY(exp.endDate)}`
                        : "→ Nay"}
                    </td>
                    <td>{exp.technologiesUsed}</td>
                    <td style={{ color: statusName.color, fontWeight: "bold" }}>
                      {statusName.text}
                    </td>
                    <td>
                      <div className="action-buttons">
                        {(currentPermission?.PROJECT_PARTICIPATION?.canView ||
                          uidNow === userInfor?.userId) && (
                          <button
                            className="btn btn-primary"
                            onClick={() => {
                              setSelectedProjectId(exp.id);
                              setModalViewDetail(true);
                            }}
                          >
                            <FontAwesomeIcon icon={faEye} /> Xem
                          </button>
                        )}
                        {currentPermission?.AUDIT_LOG?.canView && (
                          <button
                            className="btn btn-secondary"
                            onClick={() => {
                              setSelectedProjectId(exp.id);
                              setModalHistory(true);
                            }}
                          >
                            <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                          </button>
                        )}
                        {(currentPermission?.PROJECT_PARTICIPATION?.canDelete ||
                          uidNow === userInfor?.userId) && (
                          <button
                            className="btn btn-danger"
                            onClick={() => handleDelete(exp.id)}
                          >
                            <FontAwesomeIcon icon={faTrash} /> Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="12" style={{ textAlign: "center" }}>
                  Không có kinh nghiệm dự án nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="employees-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            &lt;
          </button>
          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            const isActive = currentPage === page;
            return (
              <button
                key={page}
                className={`btn-pagination ${isActive ? "active" : ""}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            &gt;
          </button>
        </div>
      )}

      {modalAdd && (
        <ModalAddProjectExperience
          show={modalAdd}
          onClose={() => setModalAdd(false)}
          userInfor={userInfor}
          uidNow={uidNow}
          onSave={() => {
            fetchUnreadNotificationCount();
            if (uidNow !== userInfor?.userId) {
              fetchMyExperienceList();
            } else {
              fetchExperienceList(uidNow);
            }
          }}
        />
      )}
      {modalViewDetail && (
        <ModalProjectExperienceDetail
          id={selectedProjectId}
          show={modalViewDetail}
          userInfor={userInfor}
          uidNow={uidNow}
          onClose={() => setModalViewDetail(false)}
          onSave={() => {
            fetchUnreadNotificationCount();
            if (uidNow !== userInfor?.userId) {
              fetchMyExperienceList();
            } else {
              fetchExperienceList(uidNow);
            }
          }}
        />
      )}
      {modalHistory && (
        <ModalProjectExperienceHistory
          id={selectedProjectId}
          show={modalHistory}
          userInfor={userInfor}
          uidNow={uidNow}
          onClose={() => setModalHistory(false)}
        />
      )}
    </div>
  );
};

export default ProjectExperienceList;
