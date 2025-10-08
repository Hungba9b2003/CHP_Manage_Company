import React, { useEffect, useState, useContext, useCallback } from "react";
import { AppContext } from "../../Context/AppContext";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faSearch,
  faInfoCircle,
  faBell,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import "./../../Styles/Notificaton/Notification.css";
import { useNavigate } from "react-router-dom";
import NotificationContent from "./NotificationContent";
import NotificationDetail from "./NotificationDetail";
import { toast } from "react-toastify";
// --- Helper functions for time parsing and formatting (unchanged) ---
const parseCreatedAt = (createdAtArray) => {
  let [year, month, day, hour, minute, second, nanoseconds] = createdAtArray;
  return new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    nanoseconds / 1000000
  );
};

const formatTimeAgo = (date) => {
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return `${Math.floor(interval)} năm trước`;
  interval = seconds / 2592000;
  if (interval > 1) return `${Math.floor(interval)} tháng trước`;
  interval = seconds / 86400;
  if (interval > 1) return `${Math.floor(interval)} ngày trước`;
  interval = seconds / 3600;
  if (interval > 1) return `${Math.floor(interval)} giờ trước`;
  interval = seconds / 60;
  if (interval > 1) return `${Math.floor(interval)} phút trước`;
  if (seconds < 10) return "vài giây trước";
  return `${Math.floor(seconds)} giây trước`;
};

const Notification = () => {
  const navigate = useNavigate();
  const handleProjectClick = (projectId) => {
    navigate(`/project/tasks/${projectId}`);
  };

  const { API_BACK, accessToken, fetchUnreadNotificationCount } =
    useContext(AppContext);
  const [selectedNotifications, setSelectedNotifications] = useState([]);

  const [notifications, setNotifications] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [selectedNotificationDetail, setSelectedNotificationDetail] =
    useState(null);
  const [readStatus, setReadStatus] = useState(null);

  const handleMarkOneAsRead = async (notificationId) => {
    setNotifications((prevNotifications) =>
      prevNotifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      )
    );

    try {
      await axios.post(
        `${API_BACK}/notifications/mark-as-read`,
        { ids: [notificationId] },
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
    } catch (error) {
      console.error("Lỗi khi đánh dấu một thông báo là đã đọc:", error);
    }
  };

  const handleRowClick = (notification) => {
    setSelectedNotificationDetail(notification);
    if (!notification.read) {
      handleMarkOneAsRead(notification.id);
    }
  };

  const handleClosePopup = () => {
    setSelectedNotificationDetail(null);
  };

  const fetchNotifications = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BACK}/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          page: currentPage - 1,
          size: pageSize,
          readStatus: readStatus,
        },
      });
      const data = response.data.data;
      setNotifications(data.data);
      setTotalPages(data.totalPages);
      setLoading(false);
      if (currentPage > data.totalPages && data.totalPages > 0) {
        setCurrentPage(1);
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
      setError(
        "Không thể tải thông báo. " +
          (err.response?.data?.message || "Có lỗi xảy ra.")
      );
      setNotifications([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [readStatus, currentPage, pageSize, accessToken]);

  const handleMarkSelectedRead = async () => {
    if (selectedNotifications.length === 0) return;

    try {
      await axios.post(
        `${API_BACK}/notifications/mark-as-read`,
        { ids: selectedNotifications },
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setNotifications((prevNotifications) =>
        prevNotifications.map((notif) =>
          selectedNotifications.includes(notif.id)
            ? { ...notif, read: true }
            : notif
        )
      );
      setSelectedNotifications([]);
      toast.success("Các thông báo đã chọn đã được đánh dấu là đã đọc.");
      fetchUnreadNotificationCount();
    } catch (error) {
      console.error("Error marking selected notifications as read:", error);
      toast.error(
        "Không thể đánh dấu các thông báo đã chọn. " +
          (error.response?.data?.message || "Lỗi không xác định.")
      );
    }
  };

  const handleMarkAllRead = async () => {
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn đánh dấu tất cả thông báo là đã đọc?"
    );
    if (!confirm) return;

    try {
      await axios.post(
        `${API_BACK}/notifications/mark-all-as-read`,
        {},
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setNotifications((prevNotifications) =>
        prevNotifications.map((notif) => ({ ...notif, read: true }))
      );
      toast.success("Tất cả thông báo đã được đánh dấu là đã đọc.");
      fetchUnreadNotificationCount();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      toast.error(
        "Không thể đánh dấu tất cả thông báo là đã đọc. " +
          error.response.data.message
      );
    }
  };

  const handleCheckboxChange = (notificationId) => {
    setSelectedNotifications((prevSelected) => {
      if (prevSelected.includes(notificationId)) {
        return prevSelected.filter((id) => id !== notificationId);
      } else {
        return [...prevSelected, notificationId];
      }
    });
  };

  const unreadOnPage = notifications.filter((notif) => !notif.read);
  const unreadIdsOnPage = unreadOnPage.map((notif) => notif.id);

  const areAllUnreadSelected =
    unreadIdsOnPage.length > 0 &&
    unreadIdsOnPage.every((id) => selectedNotifications.includes(id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedNotifications(unreadIdsOnPage);
    } else {
      setSelectedNotifications([]);
    }
  };

  // NEW LOGIC FOR PAGINATION - THÊM LOGIC MỚI CHO PHÂN TRANG
  const getPageNumbers = () => {
    const pagesToShow = 5; // Số trang muốn hiển thị trong thanh phân trang
    let startPage = Math.max(1, currentPage - Math.floor(pagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + pagesToShow - 1);

    if (endPage - startPage + 1 < pagesToShow) {
      startPage = Math.max(1, endPage - pagesToShow + 1);
    }

    const pageNumbers = [];
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  const pageNumbers = getPageNumbers();
  const showEllipsisStart = pageNumbers[0] > 1;
  const showEllipsisEnd = pageNumbers[pageNumbers.length - 1] < totalPages;

  return (
    <div className="notification-table-container">
      <div className="notification-table-header">
        <h2>Thông báo</h2>
        <div className="search-and-actions">
          <div>
            <button
              className="btn-mark-read"
              style={{ marginRight: "10px", marginBottom: "10px" }}
              onClick={handleMarkSelectedRead}
              disabled={selectedNotifications.length === 0 || loading}
            >
              Đánh dấu mục đã chọn là đã đọc ({selectedNotifications.length})
            </button>

            <button
              style={{ marginRight: "10px" }}
              className={`btn-toggle ${readStatus === null ? "active" : ""}`}
              onClick={() => {
                setSelectedNotifications([]);
                setReadStatus(null);
              }}
            >
              Tất cả
            </button>
            <button
              style={{ marginRight: "10px" }}
              className={`btn-toggle ${readStatus === "read" ? "active" : ""}`}
              onClick={() => {
                setSelectedNotifications([]);
                setReadStatus("read");
              }}
            >
              Đã đọc
            </button>
            <button
              className={`btn-toggle ${
                readStatus === "unread" ? "active" : ""
              }`}
              onClick={() => {
                setSelectedNotifications([]);
                setReadStatus("unread");
              }}
            >
              Chưa đọc
            </button>
          </div>
          <button className="btn-mark-read" onClick={handleMarkAllRead}>
            Đánh dấu tất cả đã đọc
          </button>
        </div>
      </div>
      <div className="notification-table-body">
        {loading ? (
          <div className="spinner-container">
            <div className="spinner"></div>
            <p style={{ marginLeft: "15px", color: "#555" }}>
              Đang tải dữ liệu...
            </p>
          </div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : notifications.length === 0 ? (
          <div className="no-data-message">Không có thông báo nào.</div>
        ) : (
          <table className="notification-table">
            <thead>
              <tr>
                <th style={{ textAlign: "center" }}>
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={areAllUnreadSelected}
                    disabled={unreadIdsOnPage.length === 0}
                  />
                </th>
                <th>Nội dung</th>
                <th>Thời gian</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((notif) => (
                <tr
                  key={notif.id + notif.createdAt[6]}
                  className={`${!notif.read ? "unread-row" : ""} ${
                    selectedNotifications.includes(notif.id)
                      ? "selected-row"
                      : ""
                  }`}
                >
                  <td style={{ textAlign: "center" }}>
                    {!notif.read && (
                      <input
                        type="checkbox"
                        checked={selectedNotifications.includes(notif.id)}
                        onChange={() => handleCheckboxChange(notif.id)}
                      />
                    )}
                  </td>
                  <td
                    style={{
                      minWidth: "300px",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                    onClick={() => {
                      handleRowClick(notif);
                    }}
                  >
                    {<NotificationContent content={notif.content} />}
                  </td>
                  <td style={{ minWidth: "150px" }}>
                    {formatTimeAgo(parseCreatedAt(notif.createdAt))}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {!notif.read ? (
                      <span className="status-dot unread-dot"></span>
                    ) : (
                      <span className="status-dot read-dot"></span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="notification-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1 || loading}
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {/* Hiển thị nút trang 1 nếu cần */}
          {showEllipsisStart && (
            <>
              <button
                key={1}
                className={`btn-pagination ${
                  currentPage === 1 ? "active" : ""
                }`}
                onClick={() => setCurrentPage(1)}
                disabled={loading}
              >
                1
              </button>
              {showEllipsisStart && <span className="ellipsis">...</span>}
            </>
          )}

          {/* Hiển thị các nút trang xung quanh trang hiện tại */}
          {pageNumbers.map((page) => (
            <button
              key={page}
              className={`btn-pagination ${
                currentPage === page ? "active" : ""
              }`}
              onClick={() => setCurrentPage(page)}
              disabled={loading}
            >
              {page}
            </button>
          ))}

          {/* Hiển thị dấu chấm lửng và nút trang cuối cùng nếu cần */}
          {showEllipsisEnd && (
            <>
              <span className="ellipsis">...</span>
              <button
                key={totalPages}
                className={`btn-pagination ${
                  currentPage === totalPages ? "active" : ""
                }`}
                onClick={() => setCurrentPage(totalPages)}
                disabled={loading}
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            className="btn-pagination"
            disabled={currentPage === totalPages || loading}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}
      <NotificationDetail
        data={selectedNotificationDetail}
        onClose={handleClosePopup}
      />
    </div>
  );
};

export default Notification;
