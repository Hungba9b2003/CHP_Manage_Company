import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import "../../Styles/Request/Request.css";
import { AppContext } from "../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSortUp,
  faSortDown,
  faAngleLeft,
  faAngleRight,
  faPencilAlt,
  faCheckCircle,
  faTimesCircle,
  faSearch,
  faSyncAlt, // Import icon refresh
} from "@fortawesome/free-solid-svg-icons";
import ModalApprovalDetail from "./ModalApprovalDetail";
import ModalRejectReason from "./ModalRejectReason";
import { toast } from "react-toastify";

function PendingRequestList() {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [requests, setRequests] = useState([]);
  const [tempSearchTerm, setTempSearchTerm] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [sortDir, setSortDir] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;
  const [selectedRequests, setSelectedRequests] = useState([]);

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState(null);

  const [showRejectReasonModal, setShowRejectReasonModal] = useState(false);

  const [requestTypeFilter, setRequestTypeFilter] = useState("");

  const handleSearchClick = () => {
    setSearchTerm(tempSearchTerm);
    setCurrentPage(1); // Reset lại trang khi tìm kiếm mới
  };

  const handleRefresh = () => {
    setSearchTerm("");
    setTempSearchTerm("");
    setSortBy("");
    setSortDir("");
    setRequestTypeFilter("");
    setCurrentPage(1);
  };

  const getRequestTypeText = (type) => {
    switch (type) {
      case "PROJECT":
        return "Dự án";
      case "TASK":
        return "Công việc";
      case "DEPARTMENT":
        return "Bộ phận";
      case "COMPANY":
        return "Công ty";
      case "USER":
        return "Người dùng";
      case "VERIFY_CERTIFICATE":
        return "Xác minh chứng chỉ";
      case "VERIFY_PROJECT_PARTICIPATION":
        return "Xác minh kinh nghiệm dự án";
      case "VERIFY_USER_INFO":
        return "Xác minh thông tin người dùng";
      case "VERIFY_WORK_EXPERIENCE":
        return "Xác minh kinh nghiệm làm việc";
      case "VERIFY_USER_SKILL":
        return "Xác minh kỹ năng người dùng";
      default:
        return type;
    }
  };

  const formatDescription = (description) => {
    const parts = description.split(/'([^']*)'/g);
    return parts.map((part, index) => {
      if (index % 2 !== 0) {
        return <strong key={index}>{part}</strong>;
      }
      return part;
    });
  };

  const fetchRequests = async () => {
    try {
      const apiUrl = `${API_BACK}/api/approvals/pending`;

      const requestParams = {
        page: currentPage - 1,
        size: pageSize,
      };

      if (searchTerm) requestParams.searchTerm = searchTerm;
      if (sortBy) requestParams.sortBy = sortBy;
      if (sortDir) requestParams.sortDir = sortDir;
      if (requestTypeFilter) requestParams.requestType = requestTypeFilter;

      const response = await axios.get(apiUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: requestParams,
      });

      const apiData = response.data?.data;

      if (apiData) {
        setRequests(apiData.data || []);
        setTotalPages(apiData.totalPages || 1);
        setCurrentPage(apiData.currentPage ? apiData.currentPage + 1 : 1);
      } else {
        setRequests([]);
        setTotalPages(1);
        setCurrentPage(1);
      }

      setSelectedRequests([]);
    } catch (error) {
      console.error("Lỗi khi tải danh sách yêu cầu đang chờ duyệt:", error);
      const errorMessage =
        error?.response?.data?.message ||
        "Lỗi khi tải danh sách yêu cầu đang chờ duyệt.";
      toast.error(errorMessage);
      setRequests([]);
      setTotalPages(1);
      setCurrentPage(1);
    }
  };

  useEffect(() => {
    if (accessToken) {
      fetchRequests();
    }
  }, [
    accessToken,
    searchTerm,
    sortBy,
    sortDir,
    currentPage,
    requestTypeFilter,
  ]);

  const formatDate = (rawDate) => {
    if (!rawDate) return "—";
    let date;
    if (Array.isArray(rawDate) && rawDate.length >= 3) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = rawDate;
      date = new Date(year, month - 1, day, hour, minute, second);
    } else {
      date = new Date(rawDate);
    }

    if (isNaN(date.getTime())) return "—";

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;
    hours = hours ? hours : 12;

    return `${month}/${day}/${year}, ${hours}:${minutes}:${seconds} ${ampm}`;
  };

  const getStatusText = (statusCode) => {
    switch (statusCode) {
      case 0:
        return "Chờ duyệt";
      case 1:
        return "Hoàn thành";
      case 2:
        return "Đã từ chối";
      case 3:
        return "Đã hủy";
      default:
        return "Không xác định";
    }
  };

  const getStatusClass = (statusCode) => {
    switch (statusCode) {
      case 0:
        return "status-pending";
      case 1:
        return "status-approved";
      case 2:
        return "status-rejected";
      case 3:
        return "status-cancelled";
      default:
        return "";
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

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allRequestIds = requests.map((req) => req.id);
      setSelectedRequests(allRequestIds);
    } else {
      setSelectedRequests([]);
    }
  };

  const handleSelectRequest = (id) => {
    setSelectedRequests((prevSelected) =>
      prevSelected.includes(id)
        ? prevSelected.filter((reqId) => reqId !== id)
        : [...prevSelected, id]
    );
  };

  const handleApproveSelected = async () => {
    if (selectedRequests.length === 0) return;
    if (
      window.confirm(
        `Bạn có chắc muốn PHÊ DUYỆT ${selectedRequests.length} đề xuất đã chọn?`
      )
    ) {
      try {
        for (const id of selectedRequests) {
          const apiUrl = `${API_BACK}/api/approvals/${id}/approve`;
          await axios.post(
            apiUrl,
            {},
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            }
          );
        }
        toast.success("Phê duyệt thành công!");
        fetchRequests();
      } catch (error) {
        console.error("Lỗi khi phê duyệt đề xuất:", error);
        const errorMessage =
          error?.response?.data?.message ||
          "Phê duyệt thất bại. Vui lòng thử lại.";
        toast.error(errorMessage);
      }
    }
  };

  const handleRejectSelected = () => {
    if (selectedRequests.length === 0) {
      toast.info("Vui lòng chọn ít nhất một đề xuất để từ chối.");
      return;
    }
    setShowRejectReasonModal(true);
  };

  const handleRejectWithReasonForSelected = async (reason) => {
    if (selectedRequests.length === 0) return;
    try {
      for (const id of selectedRequests) {
        const apiUrl = `${API_BACK}/api/approvals/${id}/reject`;
        await axios.post(
          apiUrl,
          { reason },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
      }
      toast.success("Từ chối thành công!");
      setShowRejectReasonModal(false);
      fetchRequests();
    } catch (error) {
      console.error("Lỗi khi từ chối đề xuất:", error);
      const errorMessage =
        error?.response?.data?.message || "Từ chối thất bại. Vui lòng thử lại.";
      toast.error(errorMessage);
    }
  };

  const handleFilterButtonClick = (filterType) => {
    setRequestTypeFilter(filterType);
    setSearchTerm("");
    setTempSearchTerm(""); // Cần reset cả tempSearchTerm
    setSortBy("");
    setSortDir("");
    setCurrentPage(1);
  };

  const handleEditClick = (id) => {
    setSelectedApprovalId(id);
    setShowDetailModal(true);
  };

  return (
    <>
      <div className="request-main-wrapper">
        <div className="permission-header request-header-row">
          <h2 className="permission-title">Yều cầu đang chờ phê duyệt</h2>
          <div className="permission-actions request-header-actions">
            {selectedRequests.length > 0 && (
              <>
                <button
                  className="btn-approve-request"
                  onClick={handleApproveSelected}
                >
                  <FontAwesomeIcon icon={faCheckCircle} /> Phê duyệt (
                  {selectedRequests.length})
                </button>
                <button
                  className="btn-reject-request"
                  onClick={handleRejectSelected}
                >
                  <FontAwesomeIcon icon={faTimesCircle} /> Từ chối (
                  {selectedRequests.length})
                </button>
              </>
            )}
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm..."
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
            <button
              className="btn btn-primary ml-2"
              style={{ width: "50px", height: "40px" }}
              onClick={handleRefresh}
              title="Làm mới"
            >
              <FontAwesomeIcon icon={faSyncAlt} />
            </button>
          </div>
        </div>

        <div className="request-filter-buttons-section">
          <div className="request-filter-buttons">
            <button
              className={`request-filter-btn ${
                !requestTypeFilter ? "active" : ""
              }`}
              onClick={() => handleFilterButtonClick("")}
            >
              Tất cả
            </button>

            <button
              className={`request-filter-btn ${
                requestTypeFilter === "PROJECT" ? "active" : ""
              }`}
              onClick={() => handleFilterButtonClick("PROJECT")}
            >
              Dự án
            </button>

            <button
              className={`request-filter-btn ${
                requestTypeFilter === "TASK" ? "active" : ""
              }`}
              onClick={() => handleFilterButtonClick("TASK")}
            >
              Công việc
            </button>

            <button
              className={`request-filter-btn ${
                requestTypeFilter === "DEPARTMENT" ? "active" : ""
              }`}
              onClick={() => handleFilterButtonClick("DEPARTMENT")}
            >
              Bộ phận
            </button>

            <button
              className={`request-filter-btn ${
                requestTypeFilter === "COMPANY" ? "active" : ""
              }`}
              onClick={() => handleFilterButtonClick("COMPANY")}
            >
              Công ty
            </button>

            <button className="request-filter-btn filter-icon">
              <i className="fi fi-rr-bars-filter"></i>
            </button>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table-custom">
            <thead>
              <tr>
                <th className="sticky-col-0 action-col">
                  <input
                    type="checkbox"
                    className="request-checkbox"
                    checked={
                      selectedRequests.length === requests.length &&
                      requests.length > 0
                    }
                    onChange={handleSelectAll}
                  />
                </th>
                <th className="sticky-col-1 action-col"></th>
                <th className="sticky-col-2" onClick={() => toggleSort("id")}>
                  Mã ĐX {renderSortIcon("id")}
                </th>
                <th
                  className="sticky-col-3"
                  onClick={() => toggleSort("description")}
                >
                  Tên đề xuất {renderSortIcon("description")}
                </th>
                <th onClick={() => toggleSort("requestType")}>
                  Loại đề xuất {renderSortIcon("requestType")}
                </th>
                <th className="sticky-col-4">Người đề xuất</th>
                <th
                  className="scrollable-col"
                  onClick={() => toggleSort("createdAt")}
                >
                  Ngày tạo {renderSortIcon("createdAt")}
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.length > 0 ? (
                requests.map((request, index) => (
                  <tr key={request.id}>
                    <td className="sticky-col-0 action-col">
                      <input
                        type="checkbox"
                        className="request-checkbox"
                        checked={selectedRequests.includes(request.id)}
                        onChange={() => handleSelectRequest(request.id)}
                      />
                    </td>
                    <td className="sticky-col-1 action-col">
                      <button
                        className="request-edit-btn"
                        title="Xem đề xuất"
                        onClick={() => handleEditClick(request.id)}
                      >
                        <FontAwesomeIcon icon={faEye} />
                      </button>
                    </td>
                    <td className="sticky-col-2">{request.id}</td>
                    <td className="sticky-col-3">
                      {formatDescription(request.description)}
                    </td>
                    <td>{getRequestTypeText(request.requestType)}</td>
                    <td className="sticky-col-4">
                      {request.requesterUsername || "—"}
                    </td>
                    <td className="scrollable-col">
                      {formatDate(request.createdAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center">
                    Không có đề xuất nào đang chờ duyệt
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

      <ModalApprovalDetail
        id={selectedApprovalId}
        show={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        onSaveSuccess={fetchRequests}
        API_BACK={API_BACK}
        accessToken={accessToken}
        isFromPendingList={true}
      />

      <ModalRejectReason
        show={showRejectReasonModal}
        onClose={() => setShowRejectReasonModal(false)}
        onSubmit={handleRejectWithReasonForSelected}
      />
    </>
  );
}

export default PendingRequestList;
