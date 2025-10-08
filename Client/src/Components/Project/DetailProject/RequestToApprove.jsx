import React, { useEffect, useState, useContext, useCallback } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faSearch,
  faRedo,
  faChevronUp,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import "../../../Styles/Project/MySentRequest.css"; // Dùng chung file CSS
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";

// --- Các hàm Helper (Giữ nguyên) ---
const formatCreatedAt = (createdAtArray) => {
  if (!createdAtArray || createdAtArray.length < 6) return "N/A";
  try {
    const [year, month, day, hour, minute, second] = createdAtArray;
    const date = new Date(year, month - 1, day, hour, minute, second);
    return date.toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch (e) {
    return "Invalid Date";
  }
};
const getStatusText = (status) => {
  switch (status) {
    case 0:
      return <span className="status-pending">Đang chờ</span>;
    case 1:
      return <span className="status-approved">Đã duyệt</span>;
    case 2:
      return <span className="status-rejected">Từ chối</span>;
    default:
      return <span className="status-unknown">Không rõ</span>;
  }
};
const getRequestTypeText = (type) => {
  switch (type) {
    case "TASK":
      return "Yêu cầu công việc";
    case "PROJECT":
      return "Yêu cầu dự án";
    case "LEAVE":
      return "Yêu cầu nghỉ phép";
    default:
      return type || "Không xác định";
  }
};

const RequestsToApprove = () => {
  const { projectId } = useParams();
  const {
    API_BACK,
    accessToken,
    setApprovalRequestsCount,
    setMyRequestsCount,
  } = useContext(AppContext);
  const [showFilters, setShowFilters] = useState(false);
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 0,
    totalPages: 0,
  });

  // State cho bộ lọc, đã bỏ requestType
  const [filters, setFilters] = useState({
    status: "",
    searchTerm: "",
    page: 0,
    size: 10,
    sortBy: "createdAt",
    sortDir: "asc",
  });

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);

    const params = {
      projectId: Number(projectId),
      status: filters.status !== "" ? filters.status : null,
      searchTerm: filters.searchTerm || null,
      page: filters.page,
      size: filters.size,
      sortBy: filters.sortBy || null,
      sortDir: filters.sortDir || null,
    };

    Object.keys(params).forEach(
      (key) =>
        (params[key] === null || params[key] === "") && delete params[key]
    );

    try {
      const response = await axios.get(
        `${API_BACK}/api/approvals/my-approvals/project`,
        { params, headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (response.data.success) {
        setRequests(response.data.data.requests || []);
        setPagination({
          currentPage: response.data.data.currentPage,
          totalPages: response.data.data.totalPages,
        });
      } else {
        toast.error(response.data.message || "Không thể tải danh sách.");
        setRequests([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách cần duyệt:", err);
      const errorMessage =
        err.response?.data?.message || "Lỗi khi tải danh sách cần duyệt.";
      toast.error(errorMessage);
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters, API_BACK, accessToken, projectId]); // Thêm projectId vào dependency

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleApprovalAction = async (requestId, action) => {
    if (action === "approve") {
      if (
        !window.confirm(
          `Bạn có chắc chắn muốn PHÊ DUYỆT yêu cầu #${requestId} không?`
        )
      )
        return;
      try {
        await axios.post(
          `${API_BACK}/api/approvals/${requestId}/approve`,
          { id: requestId },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        toast.success(`Đã phê duyệt yêu cầu thành công!`);
        fetchRequests();
        setApprovalRequestsCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Lỗi khi phê duyệt yêu cầu:", err);
        const errorMessage =
          err.response?.data?.message || "Không thể thực hiện hành động.";
        toast.error(`Đã xảy ra lỗi: ${errorMessage}`);
      }
    } else if (action === "reject") {
      const reason = window.prompt(
        `Vui lòng nhập lý do từ chối cho yêu cầu #${requestId}:`
      );
      if (reason === null) return;
      if (!reason.trim()) {
        toast.warn("Lý do từ chối không được để trống.");
        return;
      }
      try {
        await axios.post(
          `${API_BACK}/api/approvals/${requestId}/reject`,
          { reason: reason, id: requestId },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        toast.success(`Đã từ chối yêu cầu thành công!`);
        fetchRequests();
        setApprovalRequestsCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Lỗi khi từ chối yêu cầu:", err);
        const errorMessage =
          err.response?.data?.message || "Không thể thực hiện hành động.";
        toast.error(`Đã xảy ra lỗi: ${errorMessage}`);
      }
    }
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value, page: 0 }));
  };
  const handleSearchTermChange = (e) => {
    setFilters((prev) => ({ ...prev, searchTerm: e.target.value }));
  };
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, page: 0 })); // Reset về trang đầu khi tìm kiếm
  };
  const handleResetFilters = () => {
    setFilters({
      status: "",
      searchTerm: "",
      page: 0,
      size: 10,
      sortBy: "createdAt",
      sortDir: "desc",
    });
  };

  return (
    <div className="my-sent-requests-container">
      <div className="filter-toggle-container">
        <button
          className="btn btn-primary"
          style={{ height: "40px" }}
          onClick={() => setShowFilters((prev) => !prev)}
        >
          <FontAwesomeIcon icon={showFilters ? faChevronUp : faChevronDown} />
          {showFilters ? " Ẩn bộ lọc" : " Hiện bộ lọc"}
        </button>
      </div>
      {showFilters && (
        <div className="requests-filters">
          <form onSubmit={handleSearchSubmit} className="filter-form">
            {/* Tất cả bộ lọc trên một hàng */}

            <div className="filter-group">
              <label htmlFor="searchTerm">Tìm kiếm:</label>
              <input
                type="text"
                id="searchTerm"
                name="searchTerm"
                value={filters.searchTerm}
                onChange={handleSearchTermChange}
                placeholder="Tìm theo mô tả, người gửi..."
              />
            </div>

            <div className="filter-group">
              <label htmlFor="status">Trạng thái:</label>
              <select
                id="status"
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
              >
                <option value="">Tất cả</option>
                <option value="0">Đang chờ</option>
                <option value="1">Đã duyệt</option>
                <option value="2">Từ chối</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="sortBy">Sắp xếp theo:</label>
              <select
                name="sortBy"
                id="sortBy"
                value={filters.sortBy}
                onChange={handleFilterChange}
              >
                <option value="createdAt">Ngày gửi</option>
                <option value="status">Trạng thái</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="sortDir">Thứ tự:</label>
              <select
                name="sortDir"
                id="sortDir"
                value={filters.sortDir}
                onChange={handleFilterChange}
              >
                <option value="desc">Giảm dần</option>
                <option value="asc">Tăng dần</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="size">Hiển thị:</label>
              <select
                name="size"
                id="size"
                value={filters.size}
                onChange={handleFilterChange}
              >
                <option value="10">10 / trang</option>
                <option value="25">25 / trang</option>
                <option value="50">50 / trang</option>
              </select>
            </div>

            <div className="filter-buttons">
              {/* <button type="submit" className="btn-filter primary">
              <FontAwesomeIcon icon={faSearch} /> Lọc
            </button> */}
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn btn-secondary"
                style={{ height: "40px" }}
              >
                <FontAwesomeIcon icon={faRedo} /> Đặt lại
              </button>
            </div>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="spinner-container">
          <div className="spinner"></div>
          <p>Đang tải...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="requests-message no-data">
          Không có yêu cầu nào cần bạn phê duyệt.
        </div>
      ) : (
        <>
          <div className="requests-table-wrapper">
            <table className="requests-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Loại yêu cầu</th>
                  <th>Mô tả</th>
                  <th>Trạng thái</th>
                  <th>Người gửi</th>
                  <th>Thời gian gửi</th>
                  <th className="col-actions">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.id}</td>
                    <td>{getRequestTypeText(request.requestType)}</td>
                    <td>{request.description}</td>
                    <td>{getStatusText(request.status)}</td>
                    <td>{request.requesterUsername}</td>
                    <td>{formatCreatedAt(request.createdAt)}</td>
                    <td>
                      {request.status === 0 ? (
                        <div className="action-buttons">
                          <button
                            className="btn-action approve"
                            onClick={() =>
                              handleApprovalAction(request.id, "approve")
                            }
                          >
                            Duyệt
                          </button>
                          <button
                            className="btn-action reject"
                            onClick={() =>
                              handleApprovalAction(request.id, "reject")
                            }
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : (
                        <span>-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="requests-pagination">
              <button
                className="btn-pagination"
                disabled={pagination.currentPage === 0}
                onClick={() => handlePageChange(pagination.currentPage - 1)}
              >
                <FontAwesomeIcon icon={faAngleLeft} />
              </button>
              {[...Array(pagination.totalPages)].map((_, i) => (
                <button
                  key={i}
                  className={`btn-pagination ${
                    pagination.currentPage === i ? "active" : ""
                  }`}
                  onClick={() => handlePageChange(i)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                className="btn-pagination"
                disabled={pagination.currentPage === pagination.totalPages - 1}
                onClick={() => handlePageChange(pagination.currentPage + 1)}
              >
                <FontAwesomeIcon icon={faAngleRight} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RequestsToApprove;
