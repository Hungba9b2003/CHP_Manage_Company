import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faInfoCircle,
  faBan,
  faSave,
  faEdit,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify"; // Sử dụng toast thay cho alert

const actions = [
  { description: "Tạo", operation: "CREATE" },
  { description: "Đọc", operation: "READ" },
  { description: "Sửa", operation: "UPDATE" },
  { description: "Xóa", operation: "DELETE" },
  { description: "Yêu cầu", operation: "SENT_REQUEST" },
  { description: "Phê duyệt", operation: "APPROVE" },
];

export default function PermissionTable({ role, onsave, onclose }) {
  // State quản lý việc chỉnh sửa
  const [isEditing, setIsEditing] = useState(false);
  // State cho danh sách quyền và tài nguyên
  const [permissions, setPermissions] = useState([]);
  const [resources, setResources] = useState([]);
  // State cho trạng thái checkbox
  const [checkedPermissions, setCheckedPermissions] = useState({});
  // State cho thông tin vai trò
  const { API_BACK, accessToken } = useContext(AppContext);
  const [roleName, setRoleName] = useState(role.name);
  const [roleDescription, setRoleDescription] = useState(role.description);
  const [cachedGuidance, setCachedGuidance] = useState({});
  const [activeGuidanceButton, setActiveGuidanceButton] = useState(null);
  // State cho modal hướng dẫn (guidance)
  const [guidanceModal, setGuidanceModal] = useState({
    visible: false,
    content: "",
    position: { top: 0, left: 0 },
  });

  // State cho modal xác nhận tùy chỉnh
  const [confirmationModal, setConfirmationModal] = useState(null);

  // Fetch dữ liệu khi component được render hoặc khi role thay đổi
  useEffect(() => {
    const fetchAllPermissions = async () => {
      try {
        const resourceRes = await axios.get(`${API_BACK}/authz/resources`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const resources = resourceRes.data.data;
        setResources(resources);

        const roleRes = await axios.get(
          `${API_BACK}/authz/roles/${role.id}/resources`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        const rolePermissions = roleRes.data.data;
        setPermissions(rolePermissions);

        // Xây dựng trạng thái checkbox ban đầu
        const initialChecked = {};
        rolePermissions.forEach((res) => {
          initialChecked[res.id] = {};
          res.permissions.forEach((perm) => {
            initialChecked[res.id][perm.operation] = true;
          });
        });
        setCheckedPermissions(initialChecked);
      } catch (error) {
        toast.error("Lỗi khi fetch dữ liệu: " + error.response.data.message);
        console.error("Lỗi khi fetch dữ liệu:", error);
      }
    };

    if (role.id) {
      fetchAllPermissions();
    }
  }, [API_BACK, accessToken, role]);

  // Hàm xử lý khi thay đổi checkbox
  const handleCheckboxChange = (resourceId, operation) => {
    setCheckedPermissions((prev) => ({
      ...prev,
      [resourceId]: {
        ...prev[resourceId],
        [operation]: !prev[resourceId]?.[operation],
      },
    }));
  };

  // Hàm xử lý lưu thay đổi
  const handleSave = async () => {
    setConfirmationModal({
      message: "Bạn có chắc chắn muốn cập nhật quyền không?",
      onConfirm: async () => {
        setConfirmationModal(null);
        try {
          const addedPermissions = [];
          const removedPermissions = [];

          resources.forEach(({ id: resourceId, code }) => {
            actions.forEach(({ operation }) => {
              const wasChecked =
                permissions
                  .find((p) => p.code === code)
                  ?.permissions.some((perm) => perm.operation === operation) ??
                false;
              const isChecked =
                checkedPermissions?.[resourceId]?.[operation] || false;

              if (!wasChecked && isChecked) {
                addedPermissions.push({
                  roleId: parseInt(role.id),
                  resourceId,
                  operation,
                });
              } else if (wasChecked && !isChecked) {
                removedPermissions.push({
                  roleId: parseInt(role.id),
                  resourceId,
                  operation,
                });
              }
            });
          });

          if (addedPermissions.length > 0) {
            await axios.post(
              `${API_BACK}/authz/roles/permissions`,
              addedPermissions,
              { headers: { Authorization: `Bearer ${accessToken}` } }
            );
          }

          if (removedPermissions.length > 0) {
            await axios.delete(`${API_BACK}/authz/roles/permissions`, {
              headers: { Authorization: `Bearer ${accessToken}` },
              data: removedPermissions,
            });
          }

          if (role.name !== roleName || role.description !== roleDescription) {
            await axios.put(
              `${API_BACK}/authz/roles`,
              { id: role.id, name: roleName, description: roleDescription },
              { headers: { Authorization: `Bearer ${accessToken}` } }
            );
          }

          onsave();
          toast.success("Cập nhật quyền thành công!");
        } catch (error) {
          console.error("Lỗi khi cập nhật quyền:", error);
          toast.error("Lỗi khi cập nhật quyền: " + error.response.data.message);
        }
      },
      onCancel: () => setConfirmationModal(null),
    });
  };

  const handleShowGuidance = async (resourceId, operation, event) => {
    // Check if the guidance is already cached
    const guidanceKey = `${resourceId}-${operation}`;
    if (cachedGuidance[guidanceKey]) {
      setGuidanceModal({
        visible: true,
        content: cachedGuidance[guidanceKey],
        position: {
          top: event.currentTarget.getBoundingClientRect().top + window.scrollY,
          left:
            event.currentTarget.getBoundingClientRect().right +
            window.scrollX +
            10,
        },
      });
      setActiveGuidanceButton(guidanceKey);
      return;
    }

    // Hide any existing modal before showing a new one
    setGuidanceModal({
      visible: false,
      content: "",
      position: { top: 0, left: 0 },
    });

    const rect = event.currentTarget.getBoundingClientRect();
    const position = {
      top: rect.top + window.scrollY,
      left: rect.right + window.scrollX + 10,
    };

    try {
      const response = await axios.get(
        `${API_BACK}/authz/permissions/guidance?resourceId=${resourceId}&operation=${operation}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const content =
        response.data.data || "Không có hướng dẫn cho chức năng này.";

      // Save the new guidance to the cache
      setCachedGuidance((prev) => ({
        ...prev,
        [guidanceKey]: content,
      }));

      setGuidanceModal({
        visible: true,
        content: content,
        position,
      });

      // Set the active button
      setActiveGuidanceButton(guidanceKey);
    } catch (error) {
      console.error("Lỗi khi lấy hướng dẫn:", error);
      const errorContent = "Không có hướng dẫn cho chức năng này.";
      // Save the error message to the cache
      setCachedGuidance((prev) => ({
        ...prev,
        [guidanceKey]: errorContent,
      }));
      setGuidanceModal({
        visible: true,
        content: errorContent,
        position,
      });
      // Set the active button
      setActiveGuidanceButton(guidanceKey);
    }
  };

  const handleDocumentClick = (e) => {
    const guidanceModalElement = document.querySelector(".guidance-modal");
    if (
      guidanceModalElement &&
      !guidanceModalElement.contains(e.target) &&
      !e.target.closest(".guidance-btn")
    ) {
      // Reset cả visible và position
      setGuidanceModal({
        visible: false,
        content: "",
        position: { top: 0, left: 0 },
      });
    }
  };

  useEffect(() => {
    if (guidanceModal.visible) {
      document.addEventListener("mousedown", handleDocumentClick);
    } else {
      document.removeEventListener("mousedown", handleDocumentClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, [guidanceModal.visible]);

  return (
    <>
      <div className="modal-overlay" onClick={onclose}>
        <div
          className="modal-content"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: "1000px", width: "90%" }}
        >
          <button className="modal-close-btn" onClick={onclose} title="Đóng">
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <div className="modal-header">
            <h2
              style={{
                marginBottom: "20px",
                fontSize: "20px",
                color: "#333",
                textAlign: "center",
              }}
            >
              Phân quyền vai trò
            </h2>
          </div>
          <div
            className="permission-table-wrapper"
            style={{ marginRight: "-30px" }}
          >
            <div className="permission-table-header flex-row">
              <div className="form-group">
                <label>Tên vai trò</label>
                <textarea
                  rows={1}
                  style={{
                    overflow: "hidden",
                    resize: "none",
                  }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  rows={2}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  style={{
                    overflow: "hidden",
                  }}
                  value={roleDescription}
                  onChange={(e) => setRoleDescription(e.target.value)}
                  disabled={!isEditing}
                />
              </div>
            </div>
            <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
              <table className="table-custom">
                <thead>
                  <tr className="permission-table-header-row">
                    <th
                      style={{ width: "20%" }}
                      className="permission-table-header permission-table-header-name"
                    >
                      Tên quyền
                    </th>
                    {actions.map(({ description, operation }) => (
                      <th
                        key={operation}
                        className="permission-table-header permission-table-header-action"
                      >
                        {description}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resources.map(({ id, description }) => (
                    <tr key={id} className="permission-table-row">
                      <td className="permission-table-cell permission-table-cell-name">
                        {description}
                      </td>
                      {actions.map(({ operation }) => (
                        <td
                          key={operation}
                          className="permission-table-cell permission-table-cell-checkbox"
                        >
                          <div
                            style={{ display: "flex", alignItems: "center" }}
                          >
                            <input
                              type="checkbox"
                              className="permission-checkbox"
                              checked={
                                checkedPermissions?.[id]?.[operation] || false
                              }
                              onChange={() =>
                                handleCheckboxChange(id, operation)
                              }
                              disabled={!isEditing}
                            />
                            <button
                              className={`guidance-btn ${
                                activeGuidanceButton === `${id}-${operation}`
                                  ? "active"
                                  : ""
                              }`}
                              title="Xem hướng dẫn"
                              onClick={(e) =>
                                handleShowGuidance(id, operation, e)
                              }
                            >
                              <FontAwesomeIcon icon={faInfoCircle} />
                            </button>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="permission-save-button_container">
            {isEditing ? (
              <>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setRoleName(role.name);
                    setRoleDescription(role.description);
                  }}
                >
                  <FontAwesomeIcon icon={faBan} />
                  Hủy
                </button>
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={handleSave}
                >
                  <FontAwesomeIcon icon={faSave} />
                  Lưu
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => setIsEditing(true)}
              >
                <FontAwesomeIcon icon={faEdit} />
                Chỉnh sửa
              </button>
            )}
          </div>
        </div>
      </div>
      {guidanceModal.visible && (
        <div
          className="guidance-modal"
          style={{
            top: guidanceModal.position.top - 150,
            left: guidanceModal.position.left - 200,
          }}
        >
          <p>{guidanceModal.content}</p>
          <button
            className="guidance-close-btn"
            onClick={() =>
              setGuidanceModal({
                ...guidanceModal,
                visible: false,
              })
            }
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
      )}
      {confirmationModal && (
        <div className="confirmation-modal-overlay">
          <div className="confirmation-modal-content">
            <h3>Xác nhận</h3>
            <p>{confirmationModal.message}</p>
            <div className="modal-actions">
              <button
                className="btn-confirm"
                onClick={confirmationModal.onConfirm}
              >
                Đồng ý
              </button>
              <button
                className="btn-cancel"
                onClick={confirmationModal.onCancel}
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
