import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { useParams } from "react-router-dom";
import ModalAddWorkExperience from "./ModalAddWorkExperience";
import ModalWorkExperienceDetail from "./ModalWorkExperienceDetail";
import ModalWorkExperienceHistory from "./ModalWorkExperienceHistory";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faClockRotateLeft,
  faTrash,
  faSortUp,
  faSortDown,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./../../../Styles/Contract/Contract.css"; // Dùng chung style

const WorkExperienceList = () => {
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

  // --- STATE MANAGEMENT ---
  const [experiences, setExperiences] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);

  // State cho tìm kiếm
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);

  // State cho sắp xếp
  const [sortBy, setSortBy] = useState("startDate");
  const [sortDir, setSortDir] = useState("desc");

  // State cho Modal và Loading
  const [isLoading, setIsLoading] = useState(true);
  const [selectedExperienceId, setSelectedExperienceId] = useState(null);
  const [modalAdd, setModalAdd] = useState(false);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [modalHistory, setModalHistory] = useState(false);

  const uidNow = userId ?? userInfor?.userId;

  // Debounce cho ô tìm kiếm
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 1000); // Tự động tìm kiếm sau 1s
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    if (userId && userId !== userIdSelected) {
      setUserIdSelected(userId);
    }
  }, [userId, userIdSelected, setUserIdSelected]);

  // useEffect chính để fetch dữ liệu khi có thay đổi
  useEffect(() => {
    if (!uidNow) return;
    if (uidNow === userInfor?.userId) {
      fetchMyExperienceList(uidNow);
    } else {
      fetchExperienceList(uidNow);
    }
  }, [uidNow, currentPage, itemsPerPage]);
  const fetchMyExperienceList = async (uid) => {
    setIsLoading(true);
    const params = {
      page: currentPage - 1,
      size: itemsPerPage,
      sortBy: sortBy,
      sortDir: sortDir,
      search: debouncedSearchTerm,
    };

    try {
      const res = await axios.get(
        `${API_BACK}/users/${uid}/work-experiences/me`,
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
      console.error("Lỗi khi lấy danh sách kinh nghiệm làm việc:", err);
      toast.error(err.response?.data?.message || "Lỗi khi lấy danh sách.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchExperienceList = async (uid) => {
    setIsLoading(true);
    const params = {
      page: currentPage - 1,
      size: itemsPerPage,
      sortBy: sortBy,
      sortDir: sortDir,
      search: debouncedSearchTerm,
    };

    try {
      const res = await axios.get(`${API_BACK}/users/${uid}/work-experiences`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: params,
      });
      if (res.data.success) {
        setExperiences(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      }
    } catch (err) {
      console.error("Lỗi khi lấy danh sách kinh nghiệm làm việc:", err);
      toast.error(err.response?.data?.message || "Lỗi khi lấy danh sách.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa kinh nghiệm làm việc này?")) {
      try {
        await axios.delete(
          `${API_BACK}/users/${uidNow}/work-experiences/${id}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        toast.success("Xóa thành công!");
        fetchExperienceList(uidNow);
        fetchUnreadNotificationCount();
      } catch (err) {
        console.error("Lỗi khi xóa kinh nghiệm làm việc:", err);
        toast.error(err.response?.data?.message || "Có lỗi xảy ra khi xóa.");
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
    if (!dateStr || !Array.isArray(dateStr)) return "Không xác định";
    const [year, month, day] = dateStr;
    return `${String(day).padStart(2, "0")}/${String(month).padStart(
      2,
      "0"
    )}/${year}`;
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
    !currentPermission?.WORK_EXPERIENCE?.canView &&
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
            Danh sách kinh nghiệm làm việc:{" "}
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
          <div className="actions-left">
            {(currentPermission?.WORK_EXPERIENCE?.canCreate ||
              uidNow === userInfor?.userId) && (
              <button
                className="btn btn-primary"
                style={{ height: "40px" }}
                onClick={() => setModalAdd(true)}
              >
                + Tạo kinh nghiệm làm việc
              </button>
            )}
            {/* <div className="search-container_header">
              <FontAwesomeIcon icon={faSearch} className="filter-icon" />
              <input
                className="search-container_header_input"
                placeholder="Tìm theo tên công ty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div> */}
          </div>

          <div className="actions-right">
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
                style={{ minWidth: "100px" }}
                onClick={() => toggleSort("companyNameSnapshot")}
              >
                Công ty {renderSortIcon("companyNameSnapshot")}
              </th>
              <th
                style={{ minWidth: "100px" }}
                onClick={() => toggleSort("positionTitle")}
              >
                Vị trí {renderSortIcon("positionTitle")}
              </th>
              <th
                style={{ minWidth: "100px" }}
                onClick={() => toggleSort("startDate")}
              >
                Thời gian {renderSortIcon("startDate")}
              </th>
              <th style={{ textAlign: "center", minWidth: "100px" }}>
                Công việc hiện tại
              </th>
              <th style={{ minWidth: "100px" }}>Trạng thái</th>
              <th style={{ textAlign: "center", minWidth: "300px" }}>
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
                    <td>{exp.companyNameSnapshot}</td>
                    <td>{exp.positionTitle}</td>
                    <td>
                      {formatToDDMMYY(exp.startDate)}{" "}
                      {exp.endDate
                        ? `→ ${formatToDDMMYY(exp.endDate)}`
                        : "→ Nay"}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {exp.isCurrentJob ? "Có" : "Không"}
                    </td>
                    <td style={{ color: statusName.color, fontWeight: "bold" }}>
                      {statusName.text}
                    </td>
                    <td>
                      <div className="action-buttons">
                        {(currentPermission?.WORK_EXPERIENCE?.canView ||
                          uidNow === userInfor?.userId) && (
                          <button
                            className="btn btn-primary"
                            onClick={() => {
                              setSelectedExperienceId(exp.id);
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
                              setSelectedExperienceId(exp.id);
                              setModalHistory(true);
                            }}
                          >
                            <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                          </button>
                        )}
                        {(currentPermission?.WORK_EXPERIENCE?.canDelete ||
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
                  Không có kinh nghiệm làm việc nào.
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
        <ModalAddWorkExperience
          show={modalAdd}
          onClose={() => setModalAdd(false)}
          userInfor={userInfor}
          onSave={() => {
            fetchUnreadNotificationCount();
            setModalAdd(false);
            fetchExperienceList(uidNow);
          }}
          userId={uidNow}
          API_BACK={API_BACK}
          accessToken={accessToken}
          uidNow={uidNow}
        />
      )}
      {modalViewDetail && (
        <ModalWorkExperienceDetail
          id={selectedExperienceId}
          show={modalViewDetail}
          userInfor={userInfor}
          onClose={() => setModalViewDetail(false)}
          onSave={() => {
            fetchUnreadNotificationCount();
            setModalViewDetail(false);
            fetchExperienceList(uidNow);
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          uidNow={uidNow}
        />
      )}
      {modalHistory && (
        <ModalWorkExperienceHistory
          id={selectedExperienceId}
          show={modalHistory}
          API_BACK={API_BACK}
          accessToken={accessToken}
          userInfor={userInfor}
          onClose={() => setModalHistory(false)}
        />
      )}
    </div>
  );
};

export default WorkExperienceList;
