import React, { useState, useEffect, useContext, useCallback } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faTrash,
  faTimes,
  faSave,
  faEdit,
  faBan,
  faSpinner,
  faInfoCircle,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";

const operations = [
  { description: "Tạo", operation: "CREATE" },
  { description: "Xem", operation: "READ" },
  { description: "Cập nhật", operation: "UPDATE" },
  { description: "Xóa", operation: "DELETE" },
  { description: "Yêu cầu", operation: "SENT_REQUEST" },
  { description: "Phê duyệt", operation: "APPROVE" },
];

export default function PermissionTableUser({ userId, onClose, onSave, user }) {
  const {
    API_BACK,
    accessToken,
    roleList,
    currentPermission,
    fetchRoleListData,
  } = useContext(AppContext);

  const [isEditing, setIsEditing] = useState(false);
  const [newPermissions, setNewPermissions] = useState(null);
  const [newPermissionTime, setNewPermissionTime] = useState(() => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const localDate = new Date(now.getTime() - offset * 60 * 1000);
    return localDate.toISOString().slice(0, 16);
  });
  const [isSaved, setIsSaved] = useState(false);
  const [permissions, setPermissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resources, setResources] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [currentRoles, setCurrentRoles] = useState([]);
  const [rolesDelete, setRolesDelete] = useState([]);
  const [rolesAdd, setRolesAdd] = useState([]);
  const [rolesUpdate, setRolesUpdate] = useState([]);
  const [userRoles, setUserRoles] = useState([]);
  const [isSelectVisible, setIsSelectVisible] = useState(false);
  const [otherPermission, setOtherPermission] = useState([]);
  const [deleteOtherPermission, setDeleteOtherPermission] = useState(null);
  const [guidanceModal, setGuidanceModal] = useState({
    visible: false,
    content: "",
    position: { top: 0, left: 0 },
  });
  const [cachedGuidance, setCachedGuidance] = useState({});
  const [activeGuidanceButton, setActiveGuidanceButton] = useState(null);
  const [rolePermissions, setRolePermissions] = useState({});
  const [isRolePermissionLoading, setIsRolePermissionLoading] = useState(false);

  function getLocalDateTimeForMin() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hour}:${minute}`;
  }

  const fetchPermissionsByRole = useCallback(
    async (roleId) => {
      if (!roleId || rolePermissions[roleId]) return;
      setIsRolePermissionLoading(true);
      try {
        const res = await axios.get(
          `${API_BACK}/authz/roles/${roleId}/resources`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        setRolePermissions((prev) => ({
          ...prev,
          [roleId]: res.data.data,
        }));
      } catch (err) {
        console.error(`Lỗi khi lấy permissions cho role ${roleId}:`, err);
        toast.error(`Lỗi khi tải quyền của vai trò.`);
      } finally {
        setIsRolePermissionLoading(false);
      }
    },
    [accessToken, API_BACK, rolePermissions]
  );

  const fetchAllInitialData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [resourceRes, userRes] = await Promise.all([
        axios.get(`${API_BACK}/authz/resources`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/authz/users/${userId}/resources`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        !roleList || roleList.length === 0
          ? fetchRoleListData()
          : Promise.resolve(),
      ]);

      setResources(resourceRes.data.data);
      const userRolesData = userRes.data.data.roles.map(
        ({ roleId, roleName }) => ({ roleId, roleName })
      );
      setOtherPermission(userRes.data.data.permissions);
      setUserRoles(userRolesData);
      setRolesUpdate(userRolesData);
      setCurrentRoles(userRolesData);

      const rolesToFetch = userRolesData.filter(
        (role) => !rolePermissions[role.roleId]
      );
      if (rolesToFetch.length > 0) {
        const promises = rolesToFetch.map((role) =>
          axios.get(`${API_BACK}/authz/roles/${role.roleId}/resources`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          })
        );
        const results = await Promise.allSettled(promises);

        const fetchedPermissions = results.reduce((acc, result, index) => {
          if (result.status === "fulfilled") {
            const roleId = rolesToFetch[index].roleId;
            acc[roleId] = result.value.data.data;
          } else {
            console.error(
              `Failed to fetch permissions for role ${rolesToFetch[index].roleId}:`,
              result.reason
            );
          }
          return acc;
        }, {});

        setRolePermissions((prev) => ({ ...prev, ...fetchedPermissions }));
      }
    } catch (error) {
      console.error("Lỗi khi tải dữ liệu ban đầu:", error);
      toast.error("Lỗi khi tải dữ liệu. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  }, [API_BACK, accessToken, userId, roleList, fetchRoleListData]);

  useEffect(() => {
    if (userId) {
      fetchAllInitialData();
    }
  }, [fetchAllInitialData, userId]);

  const handleShowGuidance = async (resourceId, operation, event) => {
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

      setCachedGuidance((prev) => ({
        ...prev,
        [guidanceKey]: content,
      }));

      setGuidanceModal({
        visible: true,
        content: content,
        position,
      });
      setActiveGuidanceButton(guidanceKey);
    } catch (error) {
      console.error("Lỗi khi lấy hướng dẫn:", error);
      const errorContent = "Không có hướng dẫn cho chức năng này.";
      setCachedGuidance((prev) => ({
        ...prev,
        [guidanceKey]: errorContent,
      }));
      setGuidanceModal({
        visible: true,
        content: errorContent,
        position,
      });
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
      setGuidanceModal({
        visible: false,
        content: "",
        position: { top: 0, left: 0 },
      });
      setActiveGuidanceButton(null);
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
  useEffect(() => {
    if (currentRoles.length > 0) {
      const allPermissionsLoaded = currentRoles.every(
        (role) => rolePermissions[role.roleId]
      );
      if (allPermissionsLoaded) {
        const perms = getPermissionsFromRoles(currentRoles, rolePermissions);
        setPermissions(perms);
      }
    } else {
      setPermissions([]);
    }
  }, [currentRoles, rolePermissions]);

  function getPermissionsFromRoles(currentRoles, loadedRolePermissions) {
    const groupedMap = new Map();

    currentRoles.forEach((role) => {
      const permissionGroups = loadedRolePermissions[role.roleId] || [];
      permissionGroups.forEach((group) => {
        const key = group.code;
        const existing = groupedMap.get(key);
        const currentPermissions = group.permissions || [];
        if (existing) {
          const combined = [...existing.permissions, ...currentPermissions];
          const seen = new Set();
          const uniquePermissions = combined.filter((p) => {
            const opKey = `${p.resource}_${p.operation}`;
            if (seen.has(opKey)) return false;
            seen.add(opKey);
            return true;
          });
          groupedMap.set(key, { ...group, permissions: uniquePermissions });
        } else {
          groupedMap.set(key, {
            ...group,
            permissions: [...currentPermissions],
          });
        }
      });
    });
    return Array.from(groupedMap.values());
  }

  const checkCheckBox = (code, operation) => {
    const resource = permissions.find((res) => res.code === code);
    if (!resource || !Array.isArray(resource.permissions)) return false;
    return resource.permissions.some((perm) => perm.operation === operation);
  };

  const handleCheckboxChange = (code, resourceId, operation) => {
    const isInOtherPermission = otherPermission.some(
      (res) =>
        res.code === code &&
        res.permissions.some((p) => p.operation === operation)
    );

    if (isInOtherPermission) {
      if (
        deleteOtherPermission?.code === code &&
        deleteOtherPermission?.operation === operation
      ) {
        setDeleteOtherPermission(null);
      } else {
        setDeleteOtherPermission({ code, resourceId, operation });
        setNewPermissions(null);
      }
    } else {
      if (
        newPermissions?.code === code &&
        newPermissions?.operation === operation
      ) {
        setNewPermissions(null);
      } else {
        setNewPermissions({ code, resourceId, operation });
        setDeleteOtherPermission(null);
      }
    }
  };

  function areRolesEqual(list1, list2) {
    if (list1.length !== list2.length) return false;
    const set1 = new Set(list1.map((r) => r.roleName));
    const set2 = new Set(list2.map((r) => r.roleName));
    for (const r of set1) {
      if (!set2.has(r)) return false;
    }
    return true;
  }

  const handleRemoveRole = (role) => {
    if (!role) return;
    setDeleteOtherPermission(null);
    setNewPermissions(null);

    const updatedRoles = currentRoles.filter(
      (r) => r.roleName !== role.roleName
    );
    setCurrentRoles(updatedRoles);
    setRolesUpdate(updatedRoles);

    if (!userRoles.find((r) => r.roleId === role.roleId)) {
      // Nếu vai trò này là mới thêm vào
      setRolesAdd((prev) => prev.filter((r) => r.roleId !== role.roleId));
    } else {
      // Nếu là vai trò ban đầu
      setRolesDelete((prev) => [
        ...(prev || []),
        { roleId: role.roleId, roleName: role.roleName },
      ]);
    }

    setIsSelectVisible(false);
  };

  const handleSelectRole = (role) => {
    if (!role) return;
    setDeleteOtherPermission(null);
    setNewPermissions(null);

    if (currentRoles.find((r) => r.roleId === role.id)) {
      setIsSelectVisible(false);
      return;
    }

    // Cập nhật các state trước khi fetch để không bị reset
    const newRoleObj = { roleId: role.id, roleName: role.name };
    const updatedRoles = [...currentRoles, newRoleObj];
    setCurrentRoles(updatedRoles);
    setRolesUpdate(updatedRoles);

    // Cập nhật rolesAdd và rolesDelete
    setRolesAdd((prev) => [...(prev || []), newRoleObj]);
    setRolesDelete((prev) =>
      prev.filter((r) => r.roleId !== newRoleObj.roleId)
    );

    // Gọi API fetch quyền cho role mới
    fetchPermissionsByRole(role.id);

    setIsSelectVisible(false);
  };

  const handleSave = async () => {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn lưu thay đổi không?"
    );
    if (!confirmed) return;
    const noChanges =
      !newPermissions &&
      !deleteOtherPermission &&
      rolesAdd.length === 0 &&
      rolesDelete.length === 0;

    if (noChanges) {
      toast.info("Chưa có thay đổi nào.");
      return;
    }

    setIsSaving(true);
    try {
      await Promise.allSettled([
        newPermissions
          ? axios.post(
              `${API_BACK}/authz/users/permissions`,
              {
                userId: userId,
                resourceId: newPermissions.resourceId,
                operation: newPermissions.operation,
                expirationDate: newPermissionTime,
              },
              { headers: { Authorization: `Bearer ${accessToken}` } }
            )
          : null,
        deleteOtherPermission
          ? axios.delete(`${API_BACK}/authz/users/permissions`, {
              headers: { Authorization: `Bearer ${accessToken}` },
              data: {
                userId: userId,
                resourceId: deleteOtherPermission.resourceId,
                operation: deleteOtherPermission.operation,
              },
            })
          : null,
        ...rolesDelete.map((role) =>
          axios.delete(`${API_BACK}/authz/users/roles`, {
            headers: { Authorization: `Bearer ${accessToken}` },
            data: { userId: userId, roleId: role.roleId },
          })
        ),
        ...rolesAdd.map((role) =>
          axios.post(
            `${API_BACK}/authz/users/roles`,
            { userId: userId, roleId: role.roleId },
            { headers: { Authorization: `Bearer ${accessToken}` } }
          )
        ),
      ]);
      toast.success("Phân quyền thành công.");
      onSave();
      setIsSaved(false);
      setIsEditing(false);
      fetchAllInitialData();
    } catch (err) {
      console.error("Lỗi khi lưu:", err);
      const errorMessage =
        err.response?.data?.message || "Lưu thất bại, vui lòng thử lại.";
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const availableRoles = roleList.filter(
    (role) => !rolesUpdate.map((r) => r.roleName).includes(role.name)
  );

  if (isLoading || !currentPermission) {
    return (
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "500px", width: "90%" }}
        >
          <div
            className="spinner-container"
            style={{ padding: "50px", textAlign: "center" }}
          >
            <div className="spinner"></div>
            <p>Đang tải thông tin...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: "1200px", width: "90%" }}
        >
          <div className="modal-header">
            <button
              className="modal-close-btn"
              onClick={onClose}
              title="Đóng"
              disabled={isSaving}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <h2
              style={{
                marginBottom: "20px",
                fontSize: "20px",
                color: "#333",
                textAlign: "center",
              }}
            >
              Phân quyền hạn: {user?.fullName || "Chưa đặt tên"}
            </h2>
          </div>
          <div className="modal-main-content" style={{ marginRight: "-20px" }}>
            <div className="permission_user-table-wrapper">
              <div style={{ marginBottom: 16, paddingRight: "2%" }}>
                <label>Vai trò :</label>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    width: "100%",
                    gap: "8px",
                  }}
                >
                  <div style={{ flex: "0 0 80%" }}>
                    <div className="permission-user-role-list">
                      {rolesUpdate.map((role, index) => {
                        const roleName = role.roleName;
                        const matched = roleList.find(
                          (r) => r.name === roleName
                        );
                        const textColor = matched?.textColor || "#000";
                        const backgroundColor =
                          matched?.backgroundColor || "#eee";
                        return (
                          <span
                            className="permission-user-role-item"
                            key={index}
                            style={{ backgroundColor, color: textColor }}
                          >
                            {roleName}
                            {isEditing && (
                              <button
                                className="permission-user-role-remove"
                                onClick={() => {
                                  handleRemoveRole(role);
                                }}
                                style={{ color: textColor }}
                                title="Xoá vai trò"
                              >
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  {isEditing && (
                    <div
                      style={{
                        flex: "0 0 20%",
                        display: "flex",
                        justifyContent: "flex-end",
                        position: "relative",
                      }}
                    >
                      <button
                        onClick={() => setIsSelectVisible((v) => !v)}
                        className="permission-user-role-add"
                        title="Thêm vai trò"
                        type="button"
                      >
                        <FontAwesomeIcon icon={faPlus} />
                      </button>
                      {isSelectVisible && (
                        <div className="permission-user-role-dropdown">
                          {availableRoles.map((role) => {
                            const matched = roleList.find(
                              (rc) => rc.name === role.name
                            );
                            const backgroundColor =
                              matched?.backgroundColor || "#f0f0f0";
                            const textColor = matched?.textColor || "#333";
                            return (
                              <div
                                key={role.id}
                                onClick={() => {
                                  handleSelectRole(role);
                                  setIsSelectVisible(false);
                                }}
                                style={{
                                  padding: "8px 12px",
                                  cursor: "pointer",
                                  backgroundColor,
                                  color: textColor,
                                }}
                                className="role-dropdown-item"
                              >
                                {role.name}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <label>Quyền hạn :</label>
              {isRolePermissionLoading ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "200px",
                  }}
                >
                  <div
                    className="spinner-container"
                    style={{ padding: "50px", textAlign: "center" }}
                  >
                    <div className="spinner"></div>
                    <p>Đang tải quyền...</p>
                  </div>
                </div>
              ) : (
                <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
                  <table className="table-custom">
                    <thead>
                      <tr className="permission-table-header-row">
                        <th
                          style={{ width: "30%" }}
                          className="permission-table-header permission-table-header-name"
                        >
                          Tên quyền
                        </th>
                        {operations.map(({ description, operation }) => (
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
                      {Array.isArray(resources) &&
                        resources.length > 0 &&
                        resources.map(({ id, description, code }) => (
                          <tr key={id} className="permission-user-table-row">
                            <td className="permission-user-table-cell permission-user-table-cell-name">
                              {description}
                            </td>
                            {operations.map(({ operation }) => {
                              const isChecked = checkCheckBox(code, operation);
                              const matchedOther = otherPermission.find(
                                (res) =>
                                  res.code === code &&
                                  res.permissions.some(
                                    (p) => p.operation === operation
                                  )
                              );
                              const isOtherPermission = !!matchedOther;
                              const isNewChecked =
                                newPermissions?.code === code &&
                                newPermissions?.operation === operation;
                              const expirationDateRaw =
                                matchedOther?.permissions.find(
                                  (p) => p.operation === operation
                                )?.expirationDate;
                              const expirationDate = expirationDateRaw
                                ? new Date(Number(expirationDateRaw))
                                : null;
                              const formattedDate = expirationDate
                                ? expirationDate.toLocaleDateString()
                                : null;
                              const isExpired =
                                expirationDate && expirationDate < new Date();
                              const isEditable = !isChecked;
                              const isDeleteChecked =
                                deleteOtherPermission?.code === code &&
                                deleteOtherPermission?.operation === operation;
                              const checkboxChecked =
                                isChecked || isDeleteChecked || isNewChecked;
                              return (
                                <td
                                  key={operation}
                                  className="permission-user-table-cell permission-user-table-cell-checkbox"
                                  style={{
                                    backgroundColor: isOtherPermission
                                      ? isExpired
                                        ? "#f8d7da"
                                        : "#fff3cd"
                                      : "inherit",
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      flexDirection: "column",
                                      alignItems: "center",
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "5px",
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        className="permission-user-checkbox"
                                        checked={checkboxChecked}
                                        disabled={!isEditable || !isEditing}
                                        onChange={() =>
                                          isEditable &&
                                          handleCheckboxChange(
                                            code,
                                            id,
                                            operation
                                          )
                                        }
                                        title={
                                          isOtherPermission && formattedDate
                                            ? `Hết hạn: ${formattedDate}`
                                            : isEditable
                                            ? "Có thể chỉnh sửa"
                                            : "Không thể chỉnh sửa"
                                        }
                                      />
                                      {/* Thêm nút guidance vào đây */}
                                      <button
                                        className={`guidance-btn ${
                                          activeGuidanceButton ===
                                          `${id}-${operation}`
                                            ? "active"
                                            : ""
                                        }`}
                                        title="Xem hướng dẫn"
                                        onClick={(e) =>
                                          handleShowGuidance(id, operation, e)
                                        }
                                        style={{
                                          background: "none",
                                          border: "none",
                                          cursor: "pointer",
                                          padding: "0",
                                          color:
                                            activeGuidanceButton ===
                                            `${id}-${operation}`
                                              ? "#007bff"
                                              : "inherit",
                                        }}
                                      >
                                        <FontAwesomeIcon icon={faInfoCircle} />
                                      </button>
                                    </div>
                                    {isOtherPermission && formattedDate && (
                                      <small
                                        style={{
                                          fontSize: "10px",
                                          color: isExpired
                                            ? "#721c24"
                                            : "#b8860b",
                                          marginTop: "2px",
                                        }}
                                      >
                                        {formattedDate}
                                      </small>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div
            className="permission-user-save-button_container modal-footer"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingRight: "2%",
            }}
          >
            {newPermissions ? (
              <input
                type="datetime-local"
                className="permission-user-datetime-input"
                value={newPermissionTime}
                onChange={(e) => setNewPermissionTime(e.target.value)}
                min={getLocalDateTimeForMin()}
                style={{
                  padding: "6px 12px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                }}
              />
            ) : (
              <div />
            )}

            {isEditing ? (
              <>
                <div style={{ justifyContent: "flex-end", display: "flex" }}>
                  <button
                    className="btn btn-danger"
                    type="button"
                    onClick={async () => {
                      setCurrentRoles(userRoles);
                      setRolesUpdate(userRoles);
                      setRolesAdd([]);
                      setRolesDelete([]);
                      setNewPermissions(null);
                      setDeleteOtherPermission(null);
                      setIsSaved(false);
                      setIsEditing(false);
                      // Tải lại các quyền ban đầu sau khi hủy
                      const initialRoleIds = userRoles.map((r) => r.roleId);
                      setRolePermissions(
                        Object.fromEntries(
                          Object.entries(rolePermissions).filter(([id]) =>
                            initialRoleIds.includes(Number(id))
                          )
                        )
                      );
                    }}
                  >
                    <FontAwesomeIcon icon={faTimes} /> Hủy
                  </button>
                  <button
                    className="btn btn-primary"
                    type="button"
                    style={{ height: "40px" }}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSave();
                    }}
                    disabled={isSaving || isSaved}
                  >
                    <FontAwesomeIcon icon={faSave} />
                    {isSaving ? "Đang lưu..." : isSaved ? "Đã lưu" : "Lưu"}
                  </button>
                </div>
              </>
            ) : (
              <>
                {currentPermission?.PERMISSION?.canUpdate && (
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => setIsEditing(true)}
                  >
                    <FontAwesomeIcon icon={faEdit} /> Chỉnh sửa
                  </button>
                )}
              </>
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
    </>
  );
}

const styles = `
.sortable-header {
  cursor: pointer;
  transition: background-color 0.2s;
}
.sortable-header:hover {
  background-color: #f0f0f0;
}
`;

const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);
