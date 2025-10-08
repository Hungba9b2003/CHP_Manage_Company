import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import "../../Styles/Experience/Experience.css";

const ModalHistoryProject = ({ id, show, onClose, API_BACK, accessToken }) => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (show && id) fetchHistory();
  }, [show, id]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_BACK}/logs/project/${id}/history`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success && Array.isArray(res.data.data)) {
        setHistory(
          res.data.data.filter((item) => Object.keys(item).length > 0)
        );
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải lịch sử dự án:", err);
    }
  };

  const formatDate = (raw) => {
    if (!raw) return "—";
    const d = new Date(raw);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`;
  };
  const formatDayDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date)) return "—";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        style={{ maxWidth: "900px", width: "95%" }}
      >
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Lịch sử thay đổi dự án</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body">
          <div className="history-table-container">
            <table className="history-table full-width-table">
              <thead>
                <tr className="no-wrap">
                  <th>#</th>
                  <th>Version</th>
                  <th>Người cập nhật</th>
                  <th>Thời gian</th>
                  <th>Tên dự án</th>
                  <th>Mô tả</th>
                  <th>Ngày bắt đầu</th>
                  <th>Ngày kết thúc</th>
                </tr>
              </thead>
              <tbody>
                {history.length > 0 ? (
                  history.map((item, index) => (
                    <tr key={index}>
                      <td className="nowrap-column">{index + 1}</td>
                      <td>{item.version || "—"}</td>
                      <td>{item.updatedBy || "—"}</td>
                      <td>{formatDate(item.updatedAt)}</td>
                      <td>{item.name || "—"}</td>
                      <td>{item.description || "—"}</td>
                      <td>{formatDayDate(item.startDate) || "—"}</td>
                      <td>{formatDayDate(item.endDate) || "—"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" style={{ textAlign: "center" }}>
                      Không có lịch sử.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalHistoryProject;
