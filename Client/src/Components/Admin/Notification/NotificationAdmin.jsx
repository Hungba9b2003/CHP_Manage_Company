// src/Components/Notification/NotificationAdmin.jsx

import React, { useEffect, useState, useContext, useCallback } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTrash,
  faAngleLeft,
  faAngleRight,
  faSearch,
  faSync,
  faPlus,
  faUndo,
} from "@fortawesome/free-solid-svg-icons";
import ModalNotificationDetail from "../../Notification/NotificationDetail";
import ModalEditNotification from "./ModalEditNotification"; // Thêm dòng này
import NotificationContent from "../../Notification/NotificationContent";
import ModalAddNotification from "./ModalAddNotification";
import { toast } from "react-toastify";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// --- Các hàm tiện ích ---
const parseCreatedAt = (createdAtArray) => {
  if (!Array.isArray(createdAtArray) || createdAtArray.length < 6) return null;
  let [year, month, day, hour, minute, second, nanoseconds] = createdAtArray;
  return new Date(
    Date.UTC(year, month - 1, day, hour, minute, second, nanoseconds / 1000000)
  );
};

const getNotificationTypeFromTitle = (title) => {
  if (!title) return "Không rõ";
  const match = title.match(/\[(.*?)\]/);
  return match ? match[1] : "Hệ thống";
};

const renderStatus = (item) => {
  if (item.isDeleted) {
    return <span className="status-badge btn-danger">Đã xóa</span>;
  }
  if (item.read) {
    return <span className="status-badge btn-success">Đã đọc</span>;
  }
  return <span className="status-badge status-warning">Chưa đọc</span>;
};

// --- Component chính ---
const NotificationAdmin = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);

  // --- State cho Modal ---
  const [modalCreate, setModalCreate] = useState(false);
  const [modalDetail, setModalDetail] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [modalEdit, setModalEdit] = useState(false); // Thêm state cho modal chỉnh sửa
  const [notificationToEdit, setNotificationToEdit] = useState(null); // Thêm state lưu thông báo cần chỉnh sửa

  // --- State cho Bộ lọc ---
  const initialFilters = {
    searchTerm: "",
    notificationType: "ALL",
    createdAtFrom: null,
    createdAtTo: null,
    isDeleted: false,
    isManualOnly: false,
    sortBy: "createdAt",
    sortDir: "desc",
  };
  const [filters, setFilters] = useState(initialFilters);
  const [localSearchTerm, setLocalSearchTerm] = useState("");

  // Loại bỏ hook useDebounce
  const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
      const handler = setTimeout(() => {
        setDebouncedValue(value);
      }, delay);
      return () => {
        clearTimeout(handler);
      };
    }, [value, delay]);
    return debouncedValue;
  };

  const debouncedSearchTerm = useDebounce(localSearchTerm, 1000);

  // Loại bỏ useEffect này để tìm kiếm không tự động chạy khi gõ
  // useEffect(() => {
  //   setFilters((prev) => ({
  //     ...prev,
  //     searchTerm: debouncedSearchTerm,
  //   }));
  //   if (debouncedSearchTerm !== filters.searchTerm) {
  //     applyFilters();
  //   }
  // }, [debouncedSearchTerm]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "searchTerm") {
      setLocalSearchTerm(value);
    } else {
      setFilters((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    }
  };

  const resetFilters = () => {
    setFilters(initialFilters);
    setLocalSearchTerm("");
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  };

  // Cập nhật hàm này để nó gọi fetchNotifications() sau khi cập nhật searchTerm
  const applyFilters = () => {
    setFilters((prev) => {
      const newFilters = { ...prev, searchTerm: localSearchTerm };
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        fetchNotifications(newFilters); // Truyền newFilters vào fetchNotifications
      }
      return newFilters;
    });
  };

  const fetchNotifications = useCallback(
    async (currentFilters = filters) => {
      if (!accessToken) return;
      setIsLoading(true);

      const params = {
        page: currentPage - 1,
        size: itemsPerPage,
        sortBy: currentFilters.sortBy,
        sortDir: currentFilters.sortDir,
      };

      if (currentFilters.searchTerm)
        params.searchTerm = currentFilters.searchTerm;
      if (
        currentFilters.notificationType &&
        currentFilters.notificationType !== "ALL"
      )
        params.notificationType = currentFilters.notificationType;
      if (currentFilters.createdAtFrom)
        params.createdAtFrom = currentFilters.createdAtFrom
          .toISOString()
          .split("T")[0];
      if (currentFilters.createdAtTo)
        params.createdAtTo = currentFilters.createdAtTo
          .toISOString()
          .split("T")[0];
      if (currentFilters.isDeleted) params.isDeleted = currentFilters.isDeleted;
      if (currentFilters.isManualOnly)
        params.isManualOnly = currentFilters.isManualOnly;

      try {
        const res = await axios.get(`${API_BACK}/notifications/all`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          params,
        });

        if (res.data.success) {
          setNotifications(res.data.data.data || []);
          setTotalPages(res.data.data.totalPages || 1);
          setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
        } else {
          toast.error(res.data.message || "Không thể lấy danh sách thông báo.");
        }
      } catch (error) {
        const errorMessage =
          error?.response?.data?.message ||
          "Lỗi kết nối khi lấy danh sách thông báo.";
        toast.error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [accessToken, currentPage, itemsPerPage, API_BACK]
  );

  useEffect(() => {
    // Gọi fetchNotifications() mà không có đối số để sử dụng filters ban đầu
    fetchNotifications();
  }, [fetchNotifications]);

  const handleDeleteRestore = async (id, isDeleted) => {
    const action = isDeleted ? "khôi phục" : "xóa";
    if (window.confirm(`Bạn có chắc chắn muốn ${action} thông báo này?`)) {
      try {
        const res = await axios.delete(`${API_BACK}/notifications/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.data.success) {
          toast.success(
            `${
              action.charAt(0).toUpperCase() + action.slice(1)
            } thông báo thành công!`
          );
          fetchNotifications();
        }
      } catch (err) {
        toast.error(
          err?.response?.data?.message || `Lỗi khi ${action} thông báo.`
        );
      }
    }
  };

  // Thêm hàm xử lý khi click "Chỉnh sửa"
  const handleEditNotification = (notification) => {
    setNotificationToEdit(notification);
    setModalDetail(false); // Đóng modal chi tiết
    setModalEdit(true); // Mở modal chỉnh sửa
  };

  const handleCloseEditModal = () => {
    setNotificationToEdit(null);
    setModalEdit(false);
  };

  const handleUpdateAndRefresh = () => {
    fetchNotifications();
    handleCloseEditModal();
  };

  const headers = [
    { key: "stt", label: "STT", width: "5%", minWidth: "50px" },
    { key: "title", label: "Tiêu đề", width: "20%", minWidth: "100px" },
    { key: "type", label: "Loại", width: "10%", minWidth: "80px" },
    { key: "content", label: "Nội dung", width: "30%", minWidth: "200px" },
    {
      key: "createdAt",
      label: "Thời gian tạo",
      width: "15%",
      minWidth: "100px",
    },
    { key: "status", label: "Trạng thái", width: "10%", minWidth: "100px" },
    {
      key: "actions",
      label: "Hành động",
      width: "10%",
      minWidth: "200px",
      align: "center",
    },
  ];

  const getPageNumbers = () => {
    const pagesToShow = 5;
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

  if (!currentPermission)
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  if (!currentPermission.NOTIFICATION?.canView) {
    return (
      <div className="no-permission">
        <h2>Bạn không có quyền truy cập trang này.</h2>
      </div>
    );
  }

  return (
    <>
      {/* Modal xem chi tiết thông báo */}
      {modalDetail && (
        <ModalNotificationDetail
          show={modalDetail}
          data={selectedNotification}
          isAdmin={true}
          onClose={() => setModalDetail(false)}
          onEdit={handleEditNotification} // Truyền hàm xử lý chỉnh sửa
        />
      )}

      {/* Modal tạo thông báo mới */}
      {modalCreate && (
        <ModalAddNotification
          show={modalCreate}
          onClose={() => setModalCreate(false)}
          onCreated={fetchNotifications}
        />
      )}

      {/* Modal chỉnh sửa thông báo */}
      {modalEdit && (
        <ModalEditNotification
          show={modalEdit}
          onClose={handleCloseEditModal}
          onUpdated={handleUpdateAndRefresh} // Gọi hàm làm mới danh sách sau khi cập nhật
          data={notificationToEdit}
        />
      )}

      <div className="base-container">
        {/* ... (Phần UI, bộ lọc, bảng dữ liệu) */}
        <div className="base-header">
          <div>
            <h3 className="base-title">Quản lý Thông báo</h3>
          </div>
        </div>

        <div className="filter-container" style={{ marginBottom: "20px" }}>
          <div className="filter-group">
            <label>Từ khóa</label>
            <input
              type="text"
              name="searchTerm"
              value={localSearchTerm}
              onChange={handleFilterChange}
              placeholder="Tìm kiếm..."
            />
          </div>

          <div className="filter-group checkbox-group">
            <div className="filter-group">
              <label style={{ textAlign: "center" }}>Loại thông báo</label>
              <select
                name="isManualOnly"
                value={filters.isManualOnly}
                onChange={handleFilterChange}
              >
                <option value="false">Tất cả</option>
                <option value="true">Tự tạo</option>
              </select>
            </div>
            {/* <input
              type="checkbox"
              name="isManualOnly"
              checked={filters.isManualOnly}
              onChange={handleFilterChange}
              className="large-checkbox"
            /> */}
          </div>
          <div className="filter-group">
            <label>Sắp xếp theo</label>
            <select
              name="sortBy"
              value={filters.sortBy}
              onChange={handleFilterChange}
            >
              <option value="createdAt">Ngày tạo</option>
              <option value="title">Tiêu đề</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Hướng sắp xếp</label>
            <select
              name="sortDir"
              value={filters.sortDir}
              onChange={handleFilterChange}
            >
              <option value="asc">Tăng dần</option>
              <option value="desc">Giảm dần</option>
            </select>
          </div>
        </div>
        <div>
          <div
            className="filter-actions"
            style={{
              marginBottom: "10px",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <div>
              <button
                className="btn btn-primary"
                style={{ height: "40px" }}
                onClick={applyFilters}
              >
                <FontAwesomeIcon icon={faSearch} /> Tìm kiếm
              </button>
              <button
                className="btn btn-secondary"
                style={{ height: "40px" }}
                onClick={resetFilters}
              >
                <FontAwesomeIcon icon={faUndo} /> Đặt lại
              </button>
            </div>
            <button
              className="btn btn-primary"
              style={{ height: "40px" }}
              onClick={() => setModalCreate(true)}
            >
              <FontAwesomeIcon icon={faPlus} /> Tạo thông báo
            </button>
          </div>
        </div>
        <div className="table-wrapper">
          {isLoading ? (
            <div className="spinner-container">
              <div className="spinner"></div>
            </div>
          ) : (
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
                    >
                      {header.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {notifications.length > 0 ? (
                  notifications.map((item, index) => {
                    const createdAtDate = parseCreatedAt(item.createdAt);
                    return (
                      <tr
                        key={item.id}
                        className={item.isDeleted ? "deleted-row" : ""}
                      >
                        <td>{indexOfFirstPage + index + 1}</td>
                        <td>{item.title}</td>
                        <td>{getNotificationTypeFromTitle(item.title)}</td>
                        <td className="content-cell">
                          <NotificationContent content={item.content} />
                        </td>
                        <td>
                          {createdAtDate
                            ? createdAtDate.toLocaleString("vi-VN")
                            : "N/A"}
                        </td>
                        <td>{renderStatus(item)}</td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn btn-primary"
                              style={{ marginLeft: "10px" }}
                              onClick={() => {
                                setSelectedNotification(item);
                                setModalDetail(true);
                              }}
                            >
                              <FontAwesomeIcon icon={faEye} /> Xem
                            </button>
                            <button
                              className="btn btn-danger"
                              onClick={() =>
                                handleDeleteRestore(item.id, item.isDeleted)
                              }
                            >
                              <FontAwesomeIcon
                                icon={item.isDeleted ? faSync : faTrash}
                              />{" "}
                              {item.isDeleted ? "Khôi phục" : "Xóa"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={headers.length}
                      style={{ textAlign: "center" }}
                    >
                      Không có dữ liệu.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {totalPages > 1 && (
          <div className="notification-pagination">
            <button
              className="btn-pagination"
              disabled={currentPage === 1 || isLoading}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              <FontAwesomeIcon icon={faAngleLeft} />
            </button>
            {showEllipsisStart && (
              <>
                <button
                  key={1}
                  className={`btn-pagination ${
                    currentPage === 1 ? "active" : ""
                  }`}
                  onClick={() => setCurrentPage(1)}
                  disabled={isLoading}
                >
                  1
                </button>
                <span className="ellipsis">...</span>
              </>
            )}
            {pageNumbers.map((page) => (
              <button
                key={page}
                className={`btn-pagination ${
                  currentPage === page ? "active" : ""
                }`}
                onClick={() => setCurrentPage(page)}
                disabled={isLoading}
              >
                {page}
              </button>
            ))}
            {showEllipsisEnd && (
              <>
                <span className="ellipsis">...</span>
                <button
                  key={totalPages}
                  className={`btn-pagination ${
                    currentPage === totalPages ? "active" : ""
                  }`}
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={isLoading}
                >
                  {totalPages}
                </button>
              </>
            )}
            <button
              className="btn-pagination"
              disabled={currentPage === totalPages || isLoading}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default NotificationAdmin;
