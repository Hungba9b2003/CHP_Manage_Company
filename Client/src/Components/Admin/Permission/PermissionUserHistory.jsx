import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
const actions = [
  { description: "Tạo", operation: "CREATE" },
  { description: "Xem", operation: "READ" },
  { description: "Cập nhật", operation: "UPDATE" },
  { description: "Xóa", operation: "DELETE" },
  { description: "Yêu cầu", operation: "SENT_REQUEST" },
  { description: "Phê duyệt", operation: "APPROVE" },
];

export default function PermissionUserHistory({ userId, userName, onClose }) {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [roleHistory, setRoleHistory] = useState([]);
  const [directPermissionHistory, setDirectPermissionHistory] = useState([]);
  const getOperationDescription = (operation) => {
    const action = actions.find((a) => a.operation === operation);
    return action ? action.description : operation;
  };
  useEffect(() => {
    if (!userId) return;

    const fetchRoleHistory = async () => {
      try {
        const res = await axios.get(`${API_BACK}/logs/user-roles/${userId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.data.success) setRoleHistory(res.data.data);
      } catch (err) {
        console.error("Error fetching role history:", err);
      }
    };

    const fetchDirectPermissionHistory = async () => {
      try {
        const res = await axios.get(
          `${API_BACK}/logs/users/${userId}/direct-permissions`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (res.data.success) setDirectPermissionHistory(res.data.data);
      } catch (err) {
        console.error("Error fetching direct permission history:", err);
      }
    };

    fetchRoleHistory();
    fetchDirectPermissionHistory();
  }, [userId, API_BACK, accessToken]);

  const formatDateTime = (arr) => {
    if (Array.isArray(arr)) {
      const [y, m, d, h, min, s] = arr;
      return `${d.toString().padStart(2, "0")}/${m
        .toString()
        .padStart(2, "0")}/${y} ${h.toString().padStart(2, "0")}:${min
          .toString()
          .padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    } else if (typeof arr === "number") {
      const date = new Date(arr);
      return date.toLocaleString("vi-VN");
    }
    return "";
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal-content pdl-20"
        style={{ maxWidth: "900px", width: "90%" }}
      >
        <div className="modal-header-fixed">
          <button
            className="modal-close-btn"
            onClick={onClose}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <h2 style={{ padding: "20px" }}>Lịch sử gán vai trò: {userName}</h2>
        </div>


        <div className="modal-main-content" style={{ marginRight: "-20px" }}>
          <table className="history-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Vai trò</th>
                <th>Hành động</th>
                <th>Người thay đổi</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {roleHistory.length > 0 ? (
                roleHistory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.userName}</td>
                    <td>{item.roleName}</td>
                    <td
                      style={{
                        color: item.action === "ADD" ? "green" : "red",
                        fontWeight: 600,
                      }}
                    >
                      {item.action}
                    </td>
                    <td>{item.changedBy}</td>
                    <td>{formatDateTime(item.changedAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="no-results">
                    Không có lịch sử gán vai trò.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <h2 style={{ marginTop: "24px", textAlign: "left" }}>
            Lịch sử gán quyền trực tiếp
          </h2>
          <table className="history-table">
            <thead>
              <tr>
                <th>Tên Quyền</th>
                <th>Thao tác</th>
                <th>Ngày hết hạn</th>
                <th>Người tạo</th>
                <th>Thời gian tạo</th>
              </tr>
            </thead>
            <tbody>
              {directPermissionHistory.length > 0 ? (
                directPermissionHistory.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.resourceDescription}</td>
                    <td>{getOperationDescription(item.operation)}</td>

                    <td>{formatDateTime(item.expirationDate)}</td>
                    <td>{item.createdBy}</td>
                    <td>{formatDateTime(item.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="no-results">
                    Không có lịch sử gán quyền trực tiếp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
      </div>
    </div>
  );
}
