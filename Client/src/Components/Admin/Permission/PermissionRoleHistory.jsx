import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {

  faTimes,
} from "@fortawesome/free-solid-svg-icons";
const actions = [
  { description: "Tạo", operation: "CREATE" },
  { description: "Xem", operation: "READ" },
  { description: "Cập nhật", operation: "UPDATE" },
  { description: "Xóa", operation: "DELETE" },
  { description: "Yêu cầu", operation: "SENT_REQUEST" },
  { description: "Phê duyệt", operation: "APPROVE" },
];

export default function PermissionRoleHistory({ role, onClose }) {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [history, setHistory] = useState([]);
  const [roleEditHistory, setRoleEditHistory] = useState([]);
  const getOperationDescription = (operation) => {
    const action = actions.find((a) => a.operation === operation);
    return action ? action.description : operation;
  };
  const formatIsoDateTime = (isoString) => {
    if (!isoString) return "";

    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0"); // tháng bắt đầu từ 0
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  };
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(
          `${API_BACK}/logs/role-permissions/${role.id}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );

        if (res.data.success) {
          setHistory(res.data.data);
        }
      } catch (error) {
        console.error("Error fetching role permission history:", error);
      }
    };

    const fetchRoleEditHistory = async () => {
      try {
        const res = await axios.get(`${API_BACK}/logs/role/${role.id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.data.success) {
          setRoleEditHistory(res.data.data);
        }
      } catch (error) {
        console.error("Error fetching role edit history:", error);
      }
    };

    fetchHistory();
    fetchRoleEditHistory();
  }, [API_BACK, accessToken, role]);

  const formatDateTime = (arr) => {
    if (!arr || arr.length < 6) return "";
    const [y, m, d, h, min, s] = arr;
    return `${String(d).padStart(2, "0")}/${String(m).padStart(
      2,
      "0"
    )}/${y} ${String(h).padStart(2, "0")}:${String(min).padStart(
      2,
      "0"
    )}:${String(s).padStart(2, "0")}`;
  };

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content pdl-20"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: "900px", width: "90%", paddingTop: "0px", paddingRight:"0px" }}
        >
          <div className="modal-header-fixed">
            <button
              className="modal-close-btn"
              onClick={onClose}
              title="Đóng"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <h2 style={{ padding: "20px" }}>Lịch sử phân quyền của role: {role?.name}</h2>
          </div>
          <div className="modal-main-content" >
            <div className="permission-history-role__container">
              <br></br>
              <h2
                className="permission-history-role__title"
                style={{ textAlign: "left" }}
              >
                Lịch sử cập nhật quyền
              </h2>
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Vai trò</th>
                    <th>Tên Quyền</th>
                    <th>Quyền</th>
                    <th>Hành động</th>
                    <th>Người thay đổi</th>
                    <th>Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length > 0 ? (
                    history.map((item) => (
                      <tr key={item.id}>
                        <td>{item.roleName}</td>
                        <td>{item.resourceDescription}</td>
                        <td>{getOperationDescription(item.permissionOperation)}</td>
                        <td>
                          <span
                            style={{
                              fontWeight: "bold",
                              color: item.action === "ADD" ? "#2e7d32" : "#c62828",
                            }}
                          >
                            {item.action === "ADD" ? "Thêm" : "Xóa"}
                          </span>
                        </td>
                        <td>{item.changedBy}</td>
                        <td>{formatDateTime(item.changedAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="permission-history-role__no-results">
                        Không có lịch sử thay đổi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              <br></br>
              <h2
                className="permission-history-role__title"
                style={{ textAlign: "left" }}
              >
                Lịch sử cập nhật thông tin vai trò
              </h2>

              <table className="history-table">
                <thead>
                  <tr>
                    <th>Tên role</th>
                    <th>Mô tả</th>
                    <th>Phiên bản</th>
                    <th>Người thay đổi</th>
                    <th>Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {roleEditHistory.length > 0 ? (
                    roleEditHistory.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td style={{ whiteSpace: "wrap", maxWidth: "400px" }}>{item.description}</td>
                        <td>{item.version}</td>
                        <td>{item.createdBy}</td>
                        <td>{formatIsoDateTime(item.updatedAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="permission-history-role__no-results">
                        Không có lịch sử chỉnh sửa vai trò.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
