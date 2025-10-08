import { useEffect, useRef, useState, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell } from "@fortawesome/free-regular-svg-icons";
import { faSync } from "@fortawesome/free-solid-svg-icons";
import { AppContext } from "../../Context/AppContext";
import "./../../Styles/Notificaton/Notification.css";
import axios from "axios";
import NotificationContent from "./NotificationContent";
import NotificationDetail from "./NotificationDetail";
import { toast } from "react-toastify";
// --- Hàm hỗ trợ xử lý thời gian (Không thay đổi) ---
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

// --- Component chính ---
const NotificationPopup = ({ unreadCount }) => {
  const [count, setCount] = useState(unreadCount || 0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { API_BACK, accessToken, fetchUnreadNotificationCount } =
    useContext(AppContext);
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(0); // Bắt đầu từ trang 0, có vẻ đúng với API của bạn
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedNotificationDetail, setSelectedNotificationDetail] =
    useState(null);
  useEffect(() => {
    setCount(unreadCount);
  }, [unreadCount]);

  // NEW STATE: Để theo dõi xem đã fetch dữ liệu lần đầu tiên cho session hiện tại hay chưa
  const [hasFetchedInitialNotifications, setHasFetchedInitialNotifications] =
    useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
        // Khi đóng dropdown, reset trạng thái đã fetch để lần sau mở lại sẽ fetch mới
        setHasFetchedInitialNotifications(false);
        // Có thể reset page và notifications ở đây cũng được, hoặc khi mở
        // setPage(0); // Reset page to 0 when dropdown closes
        // setNotifications([]); // Clear notifications when dropdown closes
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const handleClosePopup = () => {
    setSelectedNotificationDetail(null);
  };
  // Effect để fetch notifications KHI DROPDOWN MỞ VÀ CHƯA TỪNG FETCH LẦN ĐẦU
  useEffect(() => {
    // Chỉ fetch nếu accessToken tồn tại, dropdown đang mở, VÀ chưa fetch dữ liệu lần đầu
    if (accessToken && showDropdown && !hasFetchedInitialNotifications) {
      setNotifications([]); // Clear old notifications before fetching new ones
      setPage(0); // Reset page to 0 for a fresh fetch
      fetchNotifications(0);
      setHasFetchedInitialNotifications(true); // Đánh dấu đã fetch lần đầu
    }
  }, [showDropdown, accessToken, hasFetchedInitialNotifications]); // Thêm hasFetchedInitialNotifications vào dependencies

  // Effect để fetch thêm trang khi 'page' thay đổi, nhưng chỉ khi dropdown đang mở
  // Và page > 0 (tránh fetch lại trang 0 khi mở dropdown)
  useEffect(() => {
    if (showDropdown && page > 0 && accessToken) {
      fetchNotifications(page);
    }
  }, [page, showDropdown, accessToken]);

  const fetchNotifications = async (pageToFetch) => {
    // Ngăn chặn fetch nếu không có accessToken
    if (!accessToken) {
      console.warn("Không có accessToken, không thể tải thông báo.");
      setLoading(false); // Đảm bảo loading được tắt
      return;
    }

    try {
      setLoading(true);
      const response = await axios.get(`${API_BACK}/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { page: pageToFetch, size: 8 },
      });
      const data = response.data.data;

      // Thêm thông báo mới vào danh sách hiện có
      // Đảm bảo không thêm trùng lặp nếu có
      setNotifications((prev) => {
        const newNotifications = data.data.filter(
          (newNotif) => !prev.some((oldNotif) => oldNotif.id === newNotif.id)
        );
        return [...prev, ...newNotifications];
      });

      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      toast.error(
        "Không thể tải thông báo. " +
          (error.response?.data?.message || "Có lỗi xảy ra.")
      );
    } finally {
      setLoading(false);
    }
  };

  const hasMore = page + 1 < totalPages;
  const handleProjectClick = (projectId) => {
    navigate(`/project/tasks/${projectId}`);
    setShowDropdown(false); // Đóng dropdown sau khi click
  };
  const handleToggleDropdown = () => {
    setShowDropdown((prev) => !prev);
    // Khi mở dropdown, nếu đã fetch rồi thì thôi, nếu chưa thì state useEffect sẽ handle
    // Khi đóng dropdown, reset hasFetchedInitialNotifications để lần sau mở lại sẽ fetch mới
    if (showDropdown) {
      // If it's about to close
      setHasFetchedInitialNotifications(false);
    }
  };
  const handleRowClick = (notification) => {
    count > 0 && setCount((prev) => prev - 1);
    setSelectedNotificationDetail(notification);
    if (!notification.read) {
      handleMarkOneAsRead(notification.id);
    }
  };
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

  const isNotificationPage = location.pathname === "/notification";
  return (
    <>
      <div ref={dropdownRef} className="notification-wrapper">
        <div className="notification-icon-container">
          {/* Biểu tượng chuông để mở dropdown */}
          <div
            className={`notification-icon ${
              isNotificationPage ? "active-notification-icon" : ""
            }`}
            onClick={isNotificationPage ? null : handleToggleDropdown}
            style={isNotificationPage ? { cursor: "default" } : {}}
          >
            <FontAwesomeIcon icon={faBell} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </div>
          {/* Nút tải lại nằm ngay cạnh biểu tượng chuông */}
          <button
            className="btn-refresh-unread"
            onClick={fetchUnreadNotificationCount}
            title="Tải lại số thông báo chưa đọc"
          >
            <FontAwesomeIcon icon={faSync} />
          </button>
        </div>
        {showDropdown && (
          <div className="notification-dropdown-menu">
            <div className="notification-dropdown-header">
              <h5 style={{ margin: 0 }}>Thông báo</h5>
              <span
                className="view-all-header-link"
                onClick={() => {
                  navigate("/notification");
                  setShowDropdown(false);
                  setHasFetchedInitialNotifications(false); // Reset khi chuyển trang
                }}
                style={{
                  marginLeft: "auto",
                  cursor: "pointer",
                  fontSize: "0.875rem",
                  color: "#007bff",
                }}
              >
                Xem tất cả
              </span>
            </div>

            <div className="notification-dropdown-body">
              {loading && notifications.length === 0 ? ( // Chỉ hiển thị loading spinner nếu chưa có thông báo nào được tải
                <div className="spinner-container">
                  <div className="spinner"></div>
                  <p>Đang tải thông báo...</p>
                </div>
              ) : notifications.length > 0 ? (
                notifications.map((notif) => (
                  <div
                    key={`${notif.id}-${notif.createdAt[6]}`}
                    className={`notification-dropdown-item ${
                      !notif.read ? "unread" : ""
                    }`}
                    onClick={() => {
                      handleRowClick(notif);
                    }}
                  >
                    <div className="item-content">
                      <NotificationContent content={notif.content} />{" "}
                      <small className="item-time">
                        {formatTimeAgo(parseCreatedAt(notif.createdAt))}
                      </small>
                    </div>
                    {!notif.read && <span className="unread-dot" />}
                  </div>
                ))
              ) : (
                // Không có thông báo sau khi tải xong
                <div className="no-notification-text">
                  Không có thông báo mới.
                </div>
              )}
            </div>

            {hasMore && (
              <div
                className="view-all-link"
                onClick={() => {
                  if (!loading) setPage((prev) => prev + 1); // Tăng trang để fetch thêm
                }}
              >
                {loading ? "Đang tải thêm..." : "Xem thêm"}
              </div>
            )}
            {!hasMore &&
              notifications.length > 0 && ( // Chỉ hiển thị "Hết thông báo" nếu có thông báo và đã hết
                <div className="view-all-link" style={{ cursor: "default" }}>
                  Hết thông báo
                </div>
              )}
          </div>
        )}
      </div>
      <NotificationDetail
        data={selectedNotificationDetail}
        onClose={handleClosePopup}
      />
    </>
  );
};

export default NotificationPopup;
