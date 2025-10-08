import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Experience/Experience.css";

const ModalWorkExperienceHistory = ({ id, show, onClose, API_BACK, accessToken }) => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (show && id) fetchHistory();
  }, [show, id]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_BACK}/logs/work-experiences/${id}/history`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { workExperienceId: id }
      });
      if (res.data.success && Array.isArray(res.data.data)) {
        setHistory(res.data.data);
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải lịch sử kinh nghiệm:", err);
    }
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "800px", width: "95%" }}>
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Lịch sử thay đổi kinh nghiệm làm việc</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body">
          <div className="history-table-container">
            <table className="history-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Người cập nhật</th>
                  <th>Thời gian</th>
                  <th>Tên công ty</th>
                  <th>Vị trí</th>
                  <th>Thành tựu</th>
                </tr>
              </thead>
              <tbody>
                {history.length > 0 ? (
                  history.map((item, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>{item.updatedBy}</td>
                      <td>{new Date(item.updatedAt).toLocaleString()}</td>
                      <td>{item.companyNameSnapshot}</td>
                      <td>{item.positionTitle}</td>
                      <td>{item.achievements}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center" }}>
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

export default ModalWorkExperienceHistory;
