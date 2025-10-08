import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Experience/Experience.css";

const ModalProjectExperienceHistory = ({
  id,
  show,
  onClose,
  API_BACK,
  accessToken,
}) => {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (show && id) fetchHistory();
  }, [show, id]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(
        `${API_BACK}/logs/project-participations/${id}/history`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (res.data.success) {
        setHistory(res.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching project participation history:", err);
    }
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        style={{ maxWidth: "900px", width: "95%" }}
      >
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Lịch sử cập nhật</h2>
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
                  <th>Tên dự án</th>
                  <th>Vai trò</th>
                  <th>Công nghệ</th>
                  <th>Thành tựu</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(history) && history.length > 0 ? (
                  history.map((item, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>{item.updatedBy}</td>
                      <td>{new Date(item.updatedAt).toLocaleString()}</td>
                      <td>{item.projectNameSnapshot}</td>
                      <td>{item.projectRole}</td>
                      <td>{item.technologiesUsed}</td>
                      <td>{item.achievements}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center" }}>
                      Không có lịch sử cập nhật.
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

export default ModalProjectExperienceHistory;
