import React, { useState, useContext, useEffect } from "react";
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
import { toast } from "react-toastify";

function SentRequestList() {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [requests, setRequests] = useState([]);
  // Sử dụng 2 state: 1 cho input và 1 cho việc fetch data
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

  const [requestTypeFilter, setRequestTypeFilter] = useState("");
  const [showReasonId, setShowReasonId] = useState(null);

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
      const apiUrl = `${API_BACK}/api/approvals/my-requests`;

      const axiosParams = {
        page: currentPage - 1,
        size: pageSize,
      };

      if (searchTerm) axiosParams.searchTerm = searchTerm;
      if (requestTypeFilter) axiosParams.requestType = requestTypeFilter;
      if (sortBy) axiosParams.sortBy = sortBy;
      if (sortDir) axiosParams.sortDir = sortDir;

      const response = await axios.get(apiUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: axiosParams,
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
      console.error("Lỗi khi tải danh sách yêu cầu đã gửi:", error);
      const errorMessage =
        error?.response?.data?.message ||
        "Lỗi khi tải danh sách yêu cầu đã gửi.";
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
      const allRequestIds = requests
        .filter((req) => req.status === 0)
        .map((req) => req.id);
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

  const handleCancelSelected = async () => {
    if (
      window.confirm(
        `Bạn có chắc muốn HỦY ${selectedRequests.length} yêu cầu đã chọn?`
      )
    ) {
      try {
        for (const id of selectedRequests) {
          const apiUrl = `${API_BACK}/api/approvals/${id}/cancel`;
          await axios.post(
            apiUrl,
            {},
            {
              headers: { Authorization: `Bearer ${accessToken}` },
            }
          );
        }
        toast.success("Hủy thành công!");
        fetchRequests();
      } catch (error) {
        console.error("Lỗi khi hủy yêu cầu:", error);
        const errorMessage =
          error?.response?.data?.message || "Hủy thất bại. Vui lòng thử lại.";
        toast.error(errorMessage);
      }
    }
  };

  return (
    <>
      <div className="request-main-wrapper">
        <div className="permission-header request-header-row">
          <h2 className="permission-title">Yêu cầu đã gửi</h2>
          <div className="permission-actions request-header-actions">
            {selectedRequests.length > 0 && (
              <button className="btn-cancel" onClick={handleCancelSelected}>
                <FontAwesomeIcon icon={faTimesCircle} /> Hủy đã chọn (
                {selectedRequests.length})
              </button>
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
              {/* Thêm nút refresh ở đây */}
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

                <th onClick={() => toggleSort("status")}>
                  Trạng thái {renderSortIcon("status")}
                </th>
                <th
                  className="scrollable-col"
                  onClick={() => toggleSort("createdAt")}
                >
                  Ngày gửi {renderSortIcon("createdAt")}
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.length > 0 ? (
                requests.map((request) => (
                  <React.Fragment key={request.id}>
                    <tr>
                      <td className="sticky-col-0 action-col">
                        <input
                          type="checkbox"
                          className="request-checkbox"
                          checked={selectedRequests.includes(request.id)}
                          // Chỉ cho phép chọn các yêu cầu đang chờ duyệt (status === 0)
                          disabled={request.status !== 0}
                          onChange={() => handleSelectRequest(request.id)}
                        />
                      </td>
                      <td className="sticky-col-1 action-col">
                        <button
                          className="request-edit-btn"
                          title="Xem/Sửa đề xuất"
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

                      <td className="status-cell">
                        <span
                          className={`status-tag ${getStatusClass(
                            request.status
                          )}`}
                        >
                          {getStatusText(request.status)}
                        </span>
                        {request.status === 2 && request.reason && (
                          <button
                            className="btn-view-reason"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowReasonId(
                                showReasonId === request.id ? null : request.id
                              );
                            }}
                            title="Xem lý do từ chối"
                          >
                            <FontAwesomeIcon icon={faEye} /> Lý do
                          </button>
                        )}
                      </td>
                      <td className="scrollable-col">
                        {formatDate(request.createdAt)}
                      </td>
                    </tr>
                    {showReasonId === request.id && request.status === 2 && (
                      <tr>
                        <td colSpan="8" className="rejection-reason-row">
                          <strong>Lý do từ chối:</strong> {request.reason}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center">
                    Bạn chưa gửi yêu cầu nào.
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
        isFromPendingList={false}
      />
    </>
  );
}

export default SentRequestList;
