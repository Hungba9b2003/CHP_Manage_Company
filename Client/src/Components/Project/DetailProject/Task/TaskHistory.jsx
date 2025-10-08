import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import "../../../../Styles/Project/TaskHistory.css"; // Điều chỉnh đường dẫn nếu cần
import { AppContext } from "../../../../Context/AppContext"; // Điều chỉnh đường dẫn nếu cần
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import ReactDOM from "react-dom";
import { createPortal } from "react-dom";

// --- HELPERS & CONSTANTS (Để bên ngoài component) ---

const fieldMap = {
  note: "Ghi chú",
  title: "Tiêu đề",
  status: "Trạng thái",
  content: "Nội dung",
  deadline: "Ngày kết thúc",
  startDate: "Ngày bắt đầu",
  description: "Mô tả",
  isDeleted: "Trạng thái xóa",
  parentId: "Công việc cha",
  position: "Vị trí",
  requestStatus: "Trạng thái yêu cầu",
  // <<< SỬA ĐỔI: Thêm các trường số ít và số nhiều để xử lý data không nhất quán từ API >>>
  approverIds: "Người duyệt",
  assigneeIds: "Người thực hiện",
  assignerIds: "Người giao việc",
  observerIds: "Người liên quan",
  approverId: "Người duyệt",
  assigneeId: "Người thực hiện",
  assignerId: "Người giao việc",
  observerId: "Người liên quan", // Đề phòng trường hợp API trả về observerId
  approver: "Người duyệt",
  assignee: "Người thực hiện",
  assigner: "Người giao việc",
  observers: "Người liên quan",
};

const statusOptions = [
  { id: 0, name: "Đã giao" },
  { id: 1, name: "Đang tiến hành" },
  { id: 2, name: "Đã hoàn thành" },
  { id: 3, name: "Đang trì hoãn" },
  { id: 4, name: "Chậm tiến độ" },
];

const requestStatusOptions = [
  { id: 0, name: "Đang chờ duyệt" },
  { id: 1, name: "Đã phê duyệt" },
  { id: 2, name: "Đã từ chối" },
  { id: 3, name: "Đã hủy" },
  { id: 4, name: "Cần chỉnh sửa" },
];

// <<< SỬA ĐỔI: Thêm các trường số ít để xử lý data không nhất quán từ API >>>
const userRelatedFields = [
  "approverIds",
  "assigneeIds",
  "assignerIds",
  "observerIds",
  "approverId",
  "assigneeId",
  "assignerId",
  "observerId",
];

const translateFieldName = (field) => fieldMap[field] || field;

const formatUserString = (userString) => {
  if (typeof userString !== "string" || !userString) return userString;
  return userString.replace(/\s*\([^)]*\)/g, "").trim();
};

// --- CHILD COMPONENT: DeltaDetails ---

const DeltaDetails = ({ delta }) => {
  if (!delta || delta.length === 0) {
    return <span>Không có thay đổi chi tiết.</span>;
  }

  // <<< SỬA ĐỔI: Cập nhật hàm formatDisplayValue để linh hoạt hơn >>>
  const formatDisplayValue = (field, value) => {
    if (value === null || value === undefined || value === "") return "(trống)";

    // Helper kiểm tra giá trị có phải là số hay không
    const isNumeric = (val) =>
      val !== null && val !== "" && !isNaN(Number(val));

    // Xử lý trường status: chấp nhận cả ID và tên trạng thái
    if (field === "status") {
      if (isNumeric(value)) {
        const status = statusOptions.find(
          (opt) => opt.id.toString() === value.toString()
        );
        return status ? status.name : value;
      }
      return value; // Nếu không phải số, giả định nó là tên đã được format
    }

    // Xử lý trường requestStatus: chấp nhận cả ID và tên trạng thái
    if (field === "requestStatus") {
      if (isNumeric(value)) {
        const reqStatus = requestStatusOptions.find(
          (opt) => opt.id.toString() === value.toString()
        );
        return reqStatus ? reqStatus.name : value;
      }
      return value; // Nếu không phải số, giả định nó là tên đã được format
    }

    // Xử lý trường ngày tháng
    if (field === "deadline" || field === "startDate") {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString("vi-VN");
      }
      return value;
    }

    // Xử lý các trường liên quan đến người dùng
    if (userRelatedFields.includes(field)) {
      return formatUserString(value);
    }

    return value;
  };

  return (
    <ul className="delta-details-list">
      {delta.map((change, index) => (
        <li key={change.id || index} className="delta-detail-item">
          <strong>{translateFieldName(change.field)}:</strong>
          <span className="delta-from">
            "{formatDisplayValue(change.field, change.from)}"
          </span>
          <span className="delta-arrow"> → </span>
          <span className="delta-to">
            "{formatDisplayValue(change.field, change.to)}"
          </span>
        </li>
      ))}
    </ul>
  );
};

// --- DATA NORMALIZATION FUNCTION ---

const normalizeHistoryItem = (item) => {
  // Cấu trúc mới từ API (ưu tiên)
  if (item.changedAt) {
    return {
      id: `${item.taskId}-${item.version}`,
      version: item.version,
      actor: item.changedBy,
      avatar: item.avatarChanger,
      timestamp: item.changedAt,
      action: item.action,
      deltaDetails: item.delta || [], // Giữ nguyên delta từ API
    };
  }

  // Cấu trúc cũ (để tương thích ngược nếu cần)
  if (item.timestamp && item.actor) {
    let deltaDetails = [];
    if (
      item.action === "Cập nhật phân công người dùng" &&
      item.from &&
      item.to
    ) {
      for (const field in item.to) {
        if (item.to[field] !== item.from[field]) {
          deltaDetails.push({
            field: field,
            from: Array.isArray(item.from[field])
              ? item.from[field].join(", ")
              : item.from[field],
            to: Array.isArray(item.to[field])
              ? item.to[field].join(", ")
              : item.to[field],
          });
        }
      }
    }
    return {
      id: `${item.details?.id || item.action}-${item.timestamp}`,
      actor: item.actor,
      avatar: item.avatarChanger || null,
      timestamp: item.timestamp,
      action: item.action,
      deltaDetails: deltaDetails,
    };
  }
  return null;
};

// --- MAIN COMPONENT: TaskHistory (Không thay đổi logic chính) ---

const TaskHistory = ({ taskId, isOpen, onClose }) => {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchTaskHistory = async () => {
      if (!taskId || !isOpen) {
        setHistory([]);
        return;
      }

      setIsLoading(true);
      setError(null);
      setExpandedRowId(null);
      setCurrentPage(1);

      try {
        const response = await axios.get(
          `${API_BACK}/logs/tasks/${taskId}/history`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        const rawHistoryItems = response.data?.data || [];
        const normalizedHistory = rawHistoryItems
          .map(normalizeHistoryItem)
          .filter(Boolean)
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        setHistory(normalizedHistory);
      } catch (err) {
        setError(
          "Không thể tải lịch sử công việc. " +
            (err.response?.data?.message || err.message)
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchTaskHistory();
  }, [taskId, isOpen, API_BACK, accessToken]);

  const handleRowClick = (rowId) => {
    setExpandedRowId((prevId) => (prevId === rowId ? null : rowId));
  };

  const changePage = (page) => {
    setCurrentPage(page);
    setExpandedRowId(null);
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="modal-overlay" style={{ zIndex: 1001 }}>
      <div className="task-history-modal">
        <div className="modal-header" style={{ position: "relative" }}>
          <h2 className="history-title">
            Lịch sử thay đổi của công việc {taskId}
          </h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {isLoading && (
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Đang tải...</p>
          </div>
        )}
        {error && (
          <div className="task-history-container error-message">{error}</div>
        )}
        {!isLoading && !error && history.length === 0 && (
          <div className="task-history-container">
            <p>Công việc này không có lịch sử thay đổi.</p>
          </div>
        )}

        {!isLoading && !error && history.length > 0 && (
          <>
            <div className="history-table-container">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Người thay đổi</th>
                    <th>Thời gian</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => {
                    const rowId = item.id;
                    const displayDate = new Date(item.timestamp).toLocaleString(
                      "vi-VN"
                    );
                    const avatarSrc = item.avatar || "/default-avatar.png";

                    return (
                      <React.Fragment key={rowId}>
                        <tr
                          className="history-row"
                          onClick={() => handleRowClick(rowId)}
                        >
                          <td>{item.version}</td>
                          <td>
                            <div
                              style={{ display: "flex", alignItems: "center" }}
                            >
                              <img
                                src={avatarSrc}
                                alt="avatar"
                                className="avatar-changer"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = "/default-avatar.png";
                                }}
                              />
                              <span>{item.actor || "Không rõ"}</span>
                            </div>
                          </td>
                          <td>{displayDate}</td>
                          <td>{item.action || "Hành động không xác định"}</td>
                        </tr>
                        {expandedRowId === rowId && (
                          <tr className="details-row">
                            <td colSpan="4">
                              <DeltaDetails delta={item.deltaDetails} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>,
    document.getElementById("modal-root")
  );
};

export default TaskHistory;
