import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../..//Context/AppContext";
import "./../../../Styles/Department/Department.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./../../../Styles/Skill/Skill.css";
import { useParams } from "react-router-dom";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faAngleLeft,
  faAngleRight,
  faSearch,
  faAngleDoubleLeft,
  faAngleDoubleRight,
} from "@fortawesome/free-solid-svg-icons";
import ModalAddCertificate from "./ModalAddCertificate";
import ModalCertificateDetail from "./ModalCertificateDetail";
import ModalCertificateHistory from "./ModalCertificateHistory";
import ModalSearchSkill from "./../../SkillSearch";
import "./../../../Styles/Certificate/Certificate.css";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const CertificateList = () => {
  const { userId } = useParams();
  function formatToDDMMYY(dateArray) {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3) {
      return "Không rõ";
    }
    const [year, month, day] = dateArray;
    const mm = String(month).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${dd}/${mm}/${year}`;
  }
  const [cancel, setCancel] = useState(false);
  const [skillIsHave, setSkillIsHave] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);
  const [certificates, setCertificates] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState("");
  const [selectedCertificateId, setSelectedCertificateId] = useState(null);
  const [modalAdd, setModalAdd] = useState(false);
  const [modalSelectedSkill, setModalSelectedSkill] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [sortBy, setSortBy] = useState("issueDate");
  const [sortDir, setSortDir] = useState("desc");
  const [modalOpenHistory, setModalOpenHistory] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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
  const [modalHistory, setModalHistory] = useState(false);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [history, setHistory] = useState([]);
  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };
  const headers = [
    { key: "stt", label: "STT", sortable: false, width: "5%" },
    {
      key: "fullName",
      label: "Tên chứng chỉ",
      sortable: true,
      width: "25%",
      minWidth: "150px",
    },
    {
      key: "email",
      label: "Loại chứng chỉ",
      sortable: true,
      width: "20%",
      minWidth: "100px",
    },
    {
      key: "status",
      label: "Tổ chức",
      sortable: true,
      width: "20%",
      minWidth: "100px",
    },
    {
      key: "roles",
      label: "thời gian",
      sortable: false,
      width: "15%",
      minWidth: "100px",
    },
    {
      key: "verificationStatus",
      label: "Trạng thái",
      sortable: true,
      width: "15%",
      minWidth: "100px",
    },
    {
      key: "actions",
      label: "Hành động",
      sortable: false,
      width: "20%",
      minWidth: "300px",
      align: "center",
    },
  ];
  const uidNow = userId ?? userInfor?.userId;
  useEffect(() => {
    if (userId !== userIdSelected) {
      setUserIdSelected(userId);
    }
  }, [userId, userIdSelected, setUserIdSelected]);
  useEffect(() => {
    if (uidNow === userInfor?.userId) {
      fetchMyCertificate();
    } else if (uidNow === userId) {
      fetchCertificateList(uidNow);
    }
  }, [
    currentPage,
    submittedSearchTerm,
    accessToken,
    userId,
    userInfor,
    userIdSelected,
    sortBy,
    sortDir,
    itemsPerPage,
    uidNow,
  ]);
  const fetchMyCertificate = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(
        `${API_BACK}/users/11/certificates/me/search`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          params: {
            searchTerm: submittedSearchTerm,
            size: itemsPerPage,
            page: currentPage - 1,
            sortBy: sortBy,
            sortDir: sortDir,
          },
        }
      );
      if (res.data.success) {
        setCertificates(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      } else {
        toast.error("Không lấy được chứng chỉ.");
      }
      setIsLoading(false);
    } catch (err) {
      console.error("Lỗi khi gọi API lấy danh sách chứng chỉ:", err);
      toast.error(
        "Lỗi khi gọi API lấy danh sách chứng chỉ.",
        err.response.data.message
      );
      setIsLoading(false);
    }
  };
  const fetchCertificateList = async (uid) => {
    setIsLoading(true);
    try {
      const res = await axios.get(
        `${API_BACK}/users/${uid}/certificates/search`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          params: {
            userId: uid,
            searchTerm: submittedSearchTerm,
            size: itemsPerPage,
            page: currentPage - 1,
            sortBy: sortBy,
            sortDir: sortDir,
          },
        }
      );
      if (res?.data?.success) {
        setCertificates(res?.data?.data?.data || []);
        setTotalPages(res?.data?.data?.totalPages || 1);
        setIndexOfFirstPage(res?.data?.data?.pageSize * (currentPage - 1) || 0);
      } else {
        toast.error("Không lấy được chứng chỉ.");
      }
      setIsLoading(false);
    } catch (err) {
      console.error(
        "Lỗi khi gọi API lấy danh sách chứng chỉ:",
        err.response.data.message
      );
      toast.error("Lỗi khi gọi API lấy danh sách chứng chỉ.");
      setIsLoading(false);
    }
  };
  const handleDeleteCertificate = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa chứng chỉ này?")) {
      setIsLoading(true);
      try {
        const res = await axios.delete(
          `${API_BACK}/users/${uidNow}/certificates/${id}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
        if (res.data.success) {
          toast.success("Xóa chứng chỉ thành công!");
          fetchCertificateList(uidNow);
          changePage(1);
        } else {
          toast.error("Không thể xóa chứng chỉ này.");
        }
        setIsLoading(false);
        fetchUnreadNotificationCount();
      } catch (err) {
        console.error("Lỗi khi xóa chứng chỉ:", err);
        toast.error(
          "Có lỗi xảy ra khi xóa chứng chỉ." + err.response.data.message
        );
      } finally {
        setIsLoading(false);
      }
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

  if (
    !currentPermission ||
    (!currentPermission?.CERTIFICATE?.canView && uidNow !== userInfor?.userId)
  ) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <h2>Bạn không có quyền truy cập vào chức năng này.</h2>
      </div>
    );
  }
  const handleSearchClick = () => {
    setSubmittedSearchTerm(searchTerm);
    setCurrentPage(1);
  };
  if (isLoading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Đang tải danh sách chứng chỉ...</p>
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
            Danh sách chứng chỉ:{" "}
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
            {(currentPermission?.CERTIFICATE?.canCreate ||
              currentPermission?.CERTIFICATE?.canSendRequest ||
              uidNow === userInfor?.userId) && (
              <button
                className="btn btn-primary"
                style={{ height: "40px" }}
                onClick={() => setModalAdd(true)}
              >
                + Tạo chứng chỉ
              </button>
            )}
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm theo tên"
                value={searchTerm || ""}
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
          <div className="actions-right">
            <label className="base-filter-group">
              Sắp xếp:
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="issueDate">Ngày cấp</option>
                <option value="expiryDate">Ngày hết hạn</option>
                <option value="name">Tên chứng chỉ</option>
                <option value="certificateType">Loại chứng chỉ</option>
                <option value="institution">Tổ chức</option>
                <option value="verificationStatus">Trạng thái</option>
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
      </div>
      <div className="table-wrapper" style={{ maxHeight: "52vh" }}>
        <table className="table-custom">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  style={{
                    width: header.width,
                    textAlign: header.align,
                    minWidth: header.minWidth || "left",
                  }}
                  className={header.sortable ? "sortable-header" : ""}
                >
                  {header?.label}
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
                    <p>Đang tải dữ liệu chứng chỉ...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {certificates.length > 0 ? (
                certificates.map((certificate, index) => {
                  const statusName =
                    statusMap[certificate.verificationStatus] ||
                    statusMap.default;
                  return (
                    <tr key={certificate?.id}>
                      <td>{indexOfFirstPage + index + 1}</td>
                      <td>{certificate?.name}</td>
                      <td>{certificate?.certificateType}</td>
                      <td>{certificate?.institution}</td>
                      <td>
                        {formatToDDMMYY(certificate?.issueDate)}
                        {certificate?.expiryDate ? (
                          <>
                            <br />
                            <span style={{ color: "#4a90e2" }}>
                              {formatToDDMMYY(certificate?.expiryDate)}
                            </span>
                          </>
                        ) : (
                          <>
                            <br />
                            <span style={{ color: "#e74c3c" }}>
                              Không có ngày hết hạn
                            </span>
                          </>
                        )}
                      </td>
                      <td
                        style={{ color: statusName.color, fontWeight: "bold" }}
                      >
                        {statusName.text}
                      </td>
                      <td>
                        <div className="action-buttons">
                          {(currentPermission?.CERTIFICATE?.canView ||
                            uidNow === userInfor?.userId) && (
                            <button
                              className="btn btn-primary"
                              onClick={() => {
                                setSelectedCertificateId(certificate?.id);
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
                                setModalOpenHistory(true);
                              }}
                            >
                              <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch
                              sử
                            </button>
                          )}
                          {(currentPermission?.CERTIFICATE?.canDelete ||
                            userInfor?.userId === uidNow) && (
                            <button
                              className="btn btn-danger"
                              onClick={async () => {
                                await handleDeleteCertificate(certificate?.id);
                              }}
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
                    Không có chứng chỉ nào.
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      </div>
      {modalOpenHistory && (
        <ModalCertificateHistory
          onClose={() => setModalOpenHistory(false)}
          show={modalOpenHistory}
          certificateId={selectedCertificateId}
        />
      )}
      {modalHistory && (
        <div className="modal-history-department-overlay">
          <div className="modal-history-department-content">
            <h3>Lịch sử cập nhật</h3>
            <button
              className="close-history-department-modal"
              onClick={() => setModalHistory(false)}
            >
              Đóng
            </button>
            <table className="history-history-department-table">
              <thead>
                <tr>
                  <th style={{ width: "10%" }}>Phiên bản</th>
                  <th style={{ width: "10%" }}>Cập nhật bởi</th>
                  <th style={{ width: "10%" }}>Thời gian</th>
                  <th style={{ width: "5%" }}>Mã</th>
                  <th style={{ width: "12%" }}>Tên Bộ phận</th>
                  <th style={{ width: "10%" }}>Mô tả</th>
                  <th style={{ width: "12%" }}>Ngày thành lập</th>
                </tr>
              </thead>
              {!Array.isArray(history) || history.length === 0 ? (
                <p>Không có lịch sử.</p>
              ) : (
                <tbody>
                  {history.map((entry, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{entry?.updatedBy}</td>
                      <td>{new Date(entry?.updatedAt).toLocaleString()}</td>
                      <td>{entry?.departmentCode}</td>
                      <td>{entry?.name}</td>
                      <td>{entry?.description}</td>
                      <td>{entry?.establishedDate}</td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}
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
      {modalAdd && (
        <ModalAddCertificate
          show={modalAdd}
          uid={uidNow}
          userInfor={userInfor}
          currentPermission={currentPermission}
          onClose={() => {
            setModalAdd(false);
          }}
          onCreate={() => {
            fetchUnreadNotificationCount();
            setModalAdd(false);
            fetchCertificateList(uidNow);
            changePage(1);
          }}
          onSave={() => {
            fetchUnreadNotificationCount();
            setModalAdd(false);
            fetchCertificateList(uidNow);
            changePage(1);
          }}
          OpenModalSelectedSkill={() => {
            setModalSelectedSkill(true);
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          selectedSkills={selectedSkills}
          setSelectedSkills={setSelectedSkills}
          cancel={cancel}
          setCancel={setCancel}
        />
      )}
      {selectedCertificateId && (
        <ModalCertificateDetail
          show={modalViewDetail}
          currentPermission={currentPermission}
          id={selectedCertificateId}
          userInfor={userInfor}
          onClose={() => setModalViewDetail(false)}
          history={history}
          onSave={() => {
            fetchCertificateList(uidNow);
            changePage(1);
          }}
          uid={uidNow}
          API_BACK={API_BACK}
          accessToken={accessToken}
          OpenModalSelectedSkill={() => {
            setModalSelectedSkill(true);
          }}
          setSkillIsHave={setSkillIsHave}
          selectedSkills={selectedSkills}
          setSelectedSkills={setSelectedSkills}
          cancel={cancel}
          setCancel={setCancel}
        />
      )}
      {modalSelectedSkill && (
        <ModalSearchSkill
          uid={uidNow}
          cancel={cancel}
          notCreate={true}
          setCancel={setCancel}
          onSelectSkills={setSelectedSkills}
          skillIsHave={skillIsHave}
          show={modalSelectedSkill}
          onClose={() => setModalSelectedSkill(false)}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
    </div>
  );
};

export default CertificateList;
