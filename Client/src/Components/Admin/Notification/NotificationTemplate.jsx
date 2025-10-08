import React, { useState, useEffect, useContext, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faEdit,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Notificaton/NotificationTemplate.css"; // Giữ lại file CSS
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";
import NotificationTemplateDetail from "./NotificationTemplateDetail";

// --- Các hàm tiện ích (đưa ra ngoài component) ---
const formatUpdatedAt = (updatedAtArray) => {
  if (!updatedAtArray || updatedAtArray.length < 6) return "N/A";
  const [year, month, day, hour, minute, second] = updatedAtArray;
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return date.toLocaleString("vi-VN");
};

const getPaginationItems = (currentPage, totalPages) => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, i) => i);
    }
    const pages = [];
    if (currentPage > 2) {
        pages.push(0);
        if (currentPage > 3) pages.push('...');
    }
    for (let i = Math.max(0, currentPage - 2); i < Math.min(totalPages, currentPage + 3); i++) {
        pages.push(i);
    }
    if (currentPage < totalPages - 3) {
        pages.push('...');
        pages.push(totalPages - 1);
    }
    return pages;
};


const NotificationTemplate = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);

  // --- State cho Phân trang và Tìm kiếm ---
  const [currentPage, setCurrentPage] = useState(0); // API trang bắt đầu từ 0
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  
  // --- State cho Modal ---
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Debounce cho thanh tìm kiếm
  useEffect(() => {
    const handler = setTimeout(() => {
        setDebouncedSearchTerm(searchTerm);
        setCurrentPage(0); // Reset về trang đầu khi tìm kiếm
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch dữ liệu
  const fetchTemplates = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        size: pageSize,
      };
      if (debouncedSearchTerm) {
        params.search = debouncedSearchTerm;
      }
      const response = await axios.get(`${API_BACK}/admin/notification-templates`, {
        params,
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.data.success) {
        setTemplates(response.data.data.data);
        setTotalPages(response.data.data.totalPages);
      } else {
        toast.error("Không thể tải danh sách mẫu thông báo.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Có lỗi xảy ra khi tải dữ liệu.");
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [accessToken, currentPage, pageSize, debouncedSearchTerm, API_BACK]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleTemplateUpdateSuccess = (updatedTemplate) => {
    setTemplates((prev) =>
      prev.map((tpl) => tpl.id === updatedTemplate.id ? updatedTemplate : tpl)
    );
  };

  const handleEditClick = (templateId) => {
    setSelectedTemplateId(templateId);
    setShowDetailModal(true);
  };

  // --- Render Logic ---
  if (loading && templates.length === 0) return <div className="spinner-container"><div className="spinner"></div></div>;

  // Giả định key quyền là NOTIFICATION_TEMPLATE
  if (!currentPermission?.NOTIFICATION_TEMPLATE?.canView) {
    return <div className="no-permission"><h2>Bạn không có quyền truy cập trang này.</h2></div>;
  }
  
  const paginationItems = getPaginationItems(currentPage, totalPages);

  return (
    <div className="base-container">
      <div className="base-header">
        <h3>Quản lý Mẫu thông báo</h3>
        <div className="base-actions">
           <div className="search-container_header">
                <FontAwesomeIcon icon={faSearch} className="filter-icon" />
                <input
                  className="search-container_header_input"
                  placeholder="Tìm theo loại sự kiện, tiêu đề..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>
      </div>

      <div className="table-wrapper">
        {loading ? (
           <div className="spinner-container"><div className="spinner"></div></div>
        ) : templates.length === 0 ? (
          <div className="no-data-message">Không có mẫu thông báo nào.</div>
        ) : (
          <table className="table-custom">
            <thead>
              <tr>
                <th>ID</th>
                <th>Loại sự kiện</th>
                <th>Kênh</th>
                <th>Tiêu đề mẫu</th>
                <th>Loại người nhận</th>
                <th>Hoạt động</th>
                <th>Cập nhật lúc</th>
                <th style={{ textAlign: "center" }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((template) => (
                <tr key={template.id}>
                  <td style={{minWidth: "50px"}}>{template.id}</td>
                  <td>{template.eventType}</td>
                  <td>{template.channel}</td>
                  <td className="content-cell">{template.titleTemplate}</td>
                  <td>{template.recipientType}</td>
                  <td>
                    <span className={`status-badge ${template.isActive ? 'status-active' : 'status-inactive'}`}>
                        {template.isActive ? "Bật" : "Tắt"}
                    </span>
                  </td>
                  <td>{formatUpdatedAt(template.updatedAt)}</td>
                  <td style={{ textAlign: "center" }}>
                    {currentPermission?.NOTIFICATION_TEMPLATE?.canUpdate && (
                         <button className="btn-action edit-btn" onClick={() => handleEditClick(template.id)} title="Chỉnh sửa mẫu">
                            <FontAwesomeIcon icon={faEdit} />
                         </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="employees-pagination">
          <button className="btn-pagination" disabled={currentPage === 0 || loading} onClick={() => setCurrentPage(p => p - 1)}>
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {paginationItems.map((page, index) =>
            typeof page === 'number' ? (
                <button
                    key={page}
                    className={`btn-pagination ${currentPage === page ? "active" : ""}`}
                    onClick={() => setCurrentPage(page)}
                    disabled={loading}
                >
                    {page + 1}
                </button>
            ) : (
                <span key={`dots-${index}`} className="pagination-ellipsis">&hellip;</span>
            )
          )}
          <button className="btn-pagination" disabled={currentPage >= totalPages - 1 || loading} onClick={() => setCurrentPage(p => p + 1)}>
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}

      {showDetailModal && (
        <NotificationTemplateDetail
          templateId={selectedTemplateId}
          onClose={() => setShowDetailModal(false)}
          onUpdateSuccess={handleTemplateUpdateSuccess}
        />
      )}
    </div>
  );
};

export default NotificationTemplate;