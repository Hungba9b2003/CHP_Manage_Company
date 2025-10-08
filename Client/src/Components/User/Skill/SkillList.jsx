import React, {
  useEffect,
  useState,
  useContext,
  useMemo,
  useCallback,
} from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { useParams } from "react-router-dom";
import {
  faEye,
  faTrash,
  faAngleLeft,
  faAngleRight,
  faSearch,
  faClockRotateLeft,
  faAngleDoubleLeft,
  faAngleDoubleRight,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./../../../Styles/Skill/Skill.css";
import ModalSkillDetail from "./ModalSkillDetail";
import ModalAddSkill from "./ModalAddSkill";
import ModalSearchSkill from "./../../SkillSearch";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ModalSkillHistory from "./ModalSkillHistory";
import { min } from "moment";
const SkillList = () => {
  const { userId } = useParams();
  const {
    API_BACK,
    accessToken,
    userInfor,
    userInforById,
    setUserInforById,
    setUserIdSelected,
    userIdSelected,
    statusMap,
    currentPermission,
    fetchUnreadNotificationCount,
  } = useContext(AppContext);

  // --- START: THÊM CÁC STATE CẦN THIẾT ---
  const [skills, setSkills] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // Thêm state này
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState(""); // State mới để kích hoạt tìm kiếm

  const [sortBy, setSortBy] = useState("skill.name"); // Thêm state này, default theo API
  const [sortDir, setSortDir] = useState("asc"); // Thêm state này, default theo API

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSkillId, setSelectedSkillId] = useState(null);
  const [modalHistory, setModalHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [modalSelectedSkill, setModalSelectedSkill] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [cancel, setCancel] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // --- END: THÊM CÁC STATE CẦN THIẾT ---

  // Sử dụng useMemo để tối ưu việc tính toán uidNow
  const uidNow = useMemo(
    () => userId ?? userInfor?.userId,
    [userId, userInfor]
  );

  // Logic fetch dữ liệu chính, tương tự CertificateList
  useEffect(() => {
    if (!uidNow) return; // Không làm gì nếu chưa có uidNow

    // So sánh uidNow với userId của người đang đăng nhập
    if (uidNow === userInfor?.userId) {
      fetchMySkillList();
    } else {
      fetchSkillList(uidNow);
    }
  }, [
    uidNow,
    currentPage,
    submittedSearchTerm,
    accessToken,
    sortBy,
    sortDir,
    itemsPerPage,
    userInfor,
  ]); // Sửa lại dependencies để dùng submittedSearchTerm

  // Logic cập nhật userIdSelected khi param thay đổi
  useEffect(() => {
    if (userId && userId !== userIdSelected) {
      setUserInforById(null);
      setUserIdSelected(userId);
    }
  }, [userId, userIdSelected, setUserIdSelected, setUserInforById]);

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const handleSearchClick = () => {
    setSubmittedSearchTerm(searchTerm);
    setCurrentPage(1); // Reset về trang 1 khi thực hiện tìm kiếm mới
  };

  const handleCloseModalSearch = useCallback(() => {
    setModalSelectedSkill(false);
  }, []);

  // --- START: TÁCH HÀM GỌI API ---
  // Hàm lấy skill của chính mình
  const fetchMySkillList = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/users/1/skills/me/skills`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          search: submittedSearchTerm,
          size: itemsPerPage,
          page: currentPage - 1,
          sortBy: sortBy,
          sortDir: sortDir,
        },
      });
      if (res.data.success) {
        setSkills(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      } else {
        toast.error("Không lấy được danh sách kỹ năng của bạn.");
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Lỗi khi gọi lấy kỹ năng của tôi:", error);
      toast.error(error.response?.data?.message || "Lỗi máy chủ");
      setIsLoading(false);
    }
  };

  // Hàm lấy skill của người dùng khác
  const fetchSkillList = async (uid) => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/users/${uid}/skills`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          userId: uid,
          search: submittedSearchTerm,
          size: itemsPerPage,
          page: currentPage - 1,
          sortBy: sortBy,
          sortDir: sortDir,
        },
      });
      if (res.data.success) {
        setSkills(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      } else {
        toast.error("Không lấy được danh sách kỹ năng.");
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Lỗi khi gọi lấy kỹ năng:", error);
      toast.error(error.response?.data?.message || "Lỗi máy chủ");
      setIsLoading(false);
    }
  };
  // --- END: TÁCH HÀM GỌI API ---

  const handleDeleteSkill = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa kỹ năng này?")) {
      try {
        const res = await axios.delete(
          `${API_BACK}/users/${uidNow}/skills/${id}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (res.data.success) {
          toast.success("Xóa kỹ năng thành công!");
          // Gọi lại đúng hàm fetch sau khi xóa
          if (uidNow === userInfor?.userId) {
            fetchMySkillList();
          } else {
            fetchSkillList(uidNow);
          }
        } else {
          toast.error("Không thể xóa kỹ năng này.");
        }
      } catch (err) {
        console.error("Lỗi khi xóa kỹ năng:", err);
        toast.error(
          err.response?.data?.message || "Có lỗi xảy ra khi xóa kỹ năng."
        );
      }
    }
  };

  const openSkillDetail = (id) => {
    setSelectedSkillId(id);
    setShowDetailModal(true);
  };

  const handleOpenHistoryModal = (userSkillId) => {
    setSelectedSkillId(userSkillId);
    setModalHistory(true);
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

  // Cấu hình tiêu đề bảng
  const headers = [
    {
      key: "stt",
      label: "STT",
      sortable: false,
      width: "5%",
      minWidth: "50px",
      align: "center",
    },
    {
      key: "skillName",
      label: "Tên kỹ năng",
      sortable: true,
      width: "25%",
      minWidth: "150px",
    },
    {
      key: "description",
      label: "Mô tả",
      sortable: false,
      width: "20%",
      minWidth: "200px",
    },
    {
      key: "status",
      label: "Trạng thái",
      sortable: false,
      width: "15%",
      minWidth: "100px",
      align: "center",
    },
    {
      key: "actions",
      label: "Hành động",
      sortable: false,
      width: "25%",
      minWidth: "300px",
      align: "center",
    },
  ];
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
  if (!currentPermission?.USER_SKILL?.canView && uidNow !== userInfor?.userId) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <h2>Bạn không có quyền truy cập vào chức năng này.</h2>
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
            Danh sách kỹ năng:{" "}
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

        {/* --- START: CẬP NHẬT GIAO DIỆN ACTIONS --- */}
        <div className="base-actions">
          {/* NHÓM BÊN TRÁI */}
          <div className="actions-left">
            <button
              className=" btn btn-primary"
              style={{ height: "40px" }}
              onClick={() => setShowAddModal(true)}
            >
              + Thêm kỹ năng
            </button>
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm kỹ năng"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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

          {/* NHÓM BÊN PHẢI */}
          <div className="actions-right">
            <label className="base-filter-group">
              Sắp xếp:
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="skill.name">Tên kỹ năng</option>
                <option value="isVerified">Trạng thái</option>
                <option value="skill.createdAt">Ngày tạo</option>
              </select>
            </label>
            <label className="base-filter-group">
              Thứ tự:
              <select
                value={sortDir}
                onChange={(e) => setSortDir(e.target.value)}
              >
                <option value="asc">Tăng dần</option>
                <option value="desc">Giảm dần</option>
              </select>
            </label>
            <label className="base-filter-group">
              Số bản ghi/trang:
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  changePage(1);
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>
        </div>
        {/* --- END: CẬP NHẬT GIAO DIỆN ACTIONS --- */}
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  style={{
                    width: header.width,
                    textAlign: header.align,
                    minWidth: header.minWidth,
                  }}
                  className={header.sortable ? "sortable-header" : ""}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              <tr>
                <td
                  colSpan={headers.length}
                  style={{ textAlign: "center", padding: "20px" }}
                >
                  <div className="spinner-container">
                    <div className="spinner"></div>
                    <p>Đang tải dữ liệu kỹ năng...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {skills.length > 0 ? (
                skills.map((skill, index) => {
                  const statusName =
                    statusMap[skill.verificationStatus] || statusMap.default;
                  return (
                    <tr key={skill.id}>
                      <td>{indexOfFirstPage + index + 1}</td>
                      <td>{skill.skillName}</td>
                      <td>{skill.description}</td>
                      <td
                        style={{ color: statusName.color, fontWeight: "bold" }}
                      >
                        {statusName.text}
                      </td>
                      <td>
                        <div className="action-buttons">
                          {(currentPermission?.USER_SKILL?.canView ||
                            uidNow === userInfor?.userId) && (
                            <button
                              className="btn btn-primary"
                              onClick={() => openSkillDetail(skill.id)}
                            >
                              <FontAwesomeIcon icon={faEye} /> Xem
                            </button>
                          )}
                          {currentPermission?.AUDIT_LOG?.canView && (
                            <button
                              className="btn btn-secondary"
                              onClick={() => handleOpenHistoryModal(skill.id)}
                            >
                              <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch
                              sử
                            </button>
                          )}
                          {(currentPermission?.USER_SKILL?.canDelete ||
                            uidNow === userInfor?.userId) && (
                            <button
                              className="btn btn-danger"
                              onClick={() => handleDeleteSkill(skill.id)}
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
                  <td
                    colSpan={headers.length}
                    style={{
                      textAlign: "center",
                      color: "#6c757d",
                      fontStyle: "italic",
                    }}
                  >
                    Không có kỹ năng nào.
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      </div>

      {/* Pagination và Modals */}
      {totalPages > 1 && (
        <div className="employees-pagination">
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

      {/* History Modal */}
      {modalHistory && (
        <ModalSkillHistory
          id={selectedSkillId}
          show={modalHistory}
          onClose={() => setModalHistory(false)}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
      {showDetailModal && (
        <ModalSkillDetail
          currentPermission={currentPermission}
          show={showDetailModal}
          id={selectedSkillId}
          userInfor={userInfor}
          onClose={() => setShowDetailModal(false)}
          onSave={() => {
            fetchUnreadNotificationCount();
            if (uidNow === userInfor?.userId) fetchMySkillList();
            else fetchSkillList(uidNow);
            setShowDetailModal(false);
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          uid={uidNow}
        />
      )}

      {showAddModal && (
        <ModalAddSkill
          show={showAddModal}
          onClose={() => {
            setSelectedSkills([]);
            setShowAddModal(false);
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          uid={uidNow}
          onSave={() => {
            fetchUnreadNotificationCount();
            if (uidNow === userInfor?.userId) fetchMySkillList();
            else fetchSkillList(uidNow);
            setShowAddModal(false);
          }}
          OpenModalSelectedSkill={() => setModalSelectedSkill(true)}
          selectedSkills={selectedSkills}
          userInfor={userInfor}
        />
      )}
      {modalSelectedSkill && (
        <ModalSearchSkill
          uid={uidNow}
          cancel={cancel}
          setCancel={setCancel}
          onSelectSkills={setSelectedSkills}
          selectedSkillAdd={selectedSkills}
          add={showAddModal}
          show={modalSelectedSkill}
          skillIsHave={[]}
          onClose={handleCloseModalSearch}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
    </div>
  );
};

export default SkillList;
