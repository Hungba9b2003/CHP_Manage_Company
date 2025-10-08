// src/Components/Request/ModalDepartmentDetail.jsx
import axios from "axios";
import React, { useEffect, useState } from "react";
import "./../../Styles/Department/Department.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faTrashAlt,
  faBan,
  faSave,
  faEdit,
  faUndo,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import MultiUserSearch from "../User/MultiUserSearch";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";

const ModalDepartmentDetail = ({
  show,
  onClose,
  departmentId,
  API_BACK,
  accessToken,
  onSuccess,
  setSelectedDepartmentHead,
  selectedDepartmentHead,
  openModalSelectedDepartmentHead,
  handleZoomImage,
  currentPermission,
}) => {
  const [data, setData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    departmentCode: "",
    departmentHeadFullName: "",
    description: "",
    establishedDate: "",
  });
  const [departmentUsers, setDepartmentUsers] = useState([]);
  const [initialDepartmentUsers, setInitialDepartmentUsers] = useState([]); // State mới để lưu danh sách ban đầu
  const [usersToRemove, setUsersToRemove] = useState(new Set());
  const [showMultiUserModal, setShowMultiUserModal] = useState(false);

  function formatDate(dateArr) {
    if (!dateArr || dateArr.length !== 3) return "";
    const [year, month, day] = dateArr;
    const dd = day.toString().padStart(2, "0");
    const mm = month.toString().padStart(2, "0");
    return `${year}-${mm}-${dd}`;
  }
  const handleCancel = () => {
    setIsEditing(false);
    setUsersToRemove(new Set());

    // 1. Kiểm tra xem dữ liệu gốc đã được tải chưa
    if (data) {
      // 2. Reset form về trạng thái ban đầu từ state `data`
      setForm({
        name: data.name,
        departmentCode: data.departmentCode,
        description: data.description,
        establishedDate: formatDate(data.establishedDate),
      });
      // 3. Reset trưởng bộ phận từ state `data`
      setSelectedDepartmentHead(data.departmentHead);
    }

    // 4. Reset danh sách nhân sự từ state `initialDepartmentUsers`
    setDepartmentUsers(initialDepartmentUsers);
  };
  useEffect(() => {
    if (show && departmentId) {
      axios
        .get(`${API_BACK}/departments/${departmentId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        .then((res) => {
          const d = res.data.data;
          setSelectedDepartmentHead(d.departmentHead);
          setData(d);
          setForm({
            name: d.name,
            departmentCode: d.departmentCode,
            departmentHeadId: d.departmentHead?.userId || null,
            description: d.description,
            establishedDate: formatDate(d.establishedDate),
          });
        })
        .catch((error) => {
          console.error("Lỗi khi tải chi tiết bộ phận:", error);
          const apiError = error.response?.data;
          let errorMessage =
            apiError?.message || "Lỗi khi tải chi tiết bộ phận.";
          if (apiError?.data && typeof apiError.data === "object") {
            const detailedError = Object.values(apiError.data).join(", ");
            if (detailedError) {
              errorMessage = detailedError;
            }
          }
          toast.error(errorMessage);
        });

      axios
        .get(`${API_BACK}/departments/${departmentId}/users`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        .then((res) => {
          const usersData = res.data.data || [];
          setDepartmentUsers(usersData);
          setInitialDepartmentUsers(usersData); // Lưu danh sách ban đầu
          setUsersToRemove(new Set()); // Reset danh sách xóa khi tải lại
        })
        .catch((error) => {
          console.error("Lỗi khi tải nhân sự bộ phận:", error);
          const apiError = error.response?.data;
          let errorMessage =
            apiError?.message || "Lỗi khi tải nhân sự bộ phận.";
          if (apiError?.data && typeof apiError.data === "object") {
            const detailedError = Object.values(apiError.data).join(", ");
            if (detailedError) {
              errorMessage = detailedError;
            }
          }
          toast.error(errorMessage);
        });
    }
  }, [show, departmentId, API_BACK, accessToken, setSelectedDepartmentHead]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleConfirmUsersForDepartment = (usersPayload) => {
    const filteredPayload = usersPayload.filter(
      (user) => !usersToRemove.has(user.userId)
    );
    setDepartmentUsers(filteredPayload);
    setUsersToRemove(new Set());
    setShowMultiUserModal(false);
  };

  const handleRemoveUser = (userId) => {
    setUsersToRemove((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const handleSave = async () => {
    const confirmUpdate = window.confirm(
      "Bạn có chắc chắn muốn cập nhật thông tin bộ phận này không?"
    );
    if (
      form?.departmentCode?.length > 255 ||
      form?.name?.length > 255 ||
      form?.description?.length > 255
    ) {
      toast.error(
        "Mã Bộ phận, Tên Bộ phận và mô tả không được vượt quá 255 ký tự."
      );
      return;
    }
    if (!confirmUpdate) return;

    const departmentPayload = {
      departmentHeadId: selectedDepartmentHead
        ? selectedDepartmentHead.userId
        : null,
      departmentCode: form?.departmentCode,
      name: form?.name,
      description: form?.description,
      establishedDate: form?.establishedDate,
    };

    const requests = [];

    requests.push(
      axios.put(`${API_BACK}/departments/${departmentId}`, departmentPayload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
    );

    if (usersToRemove.size > 0) {
      const userIdsToDelete = Array.from(usersToRemove);
      requests.push(
        axios.delete(`${API_BACK}/departments/${departmentId}/users`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          data: { userIds: userIdsToDelete },
        })
      );
    }

    const initialUserIds = new Set(initialDepartmentUsers.map((u) => u.userId));
    const currentUserIds = new Set(departmentUsers.map((u) => u.userId));
    const usersToAdd = [...currentUserIds].filter(
      (userId) => !initialUserIds.has(userId)
    );

    if (usersToAdd.length > 0) {
      requests.push(
        axios.post(
          `${API_BACK}/departments/${departmentId}/users`,
          {
            userIds: usersToAdd,
          },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        )
      );
    }

    try {
      await Promise.all(requests);
      toast.success("Cập nhật thành công!");
      onSuccess();
      onClose();
      setSelectedDepartmentHead(null);
      setUsersToRemove(new Set());
      setInitialDepartmentUsers([]);
    } catch (error) {
      console.error("Cập nhật thất bại:", error);
      const apiError = error.response?.data;
      let errorMessage =
        apiError?.message || "Cập nhật thất bại! Vui lòng thử lại.";

      if (apiError?.data && typeof apiError.data === "object") {
        const detailedError = Object.values(apiError.data).join(", ");
        if (detailedError) {
          errorMessage += `: ${detailedError}`;
        }
      }

      toast.error(errorMessage);
    }
  };
  if (!show) return null;
  if (!currentPermission)
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  return createPortal(
    <div className="modal-department-overlay" style={{ zIndex: 1000 }}>
      <div
        className="modal-department-content"
        style={{ maxWidth: "900px", width: "95%" }}
      >
        {/* ========== MODAL HEADER ========== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #eee",
            paddingBottom: "10px",
            marginBottom: "20px",
          }}
        >
          <h2 style={{ flex: 1, margin: 0 }}>Chi tiết & Chỉnh sửa Bộ phận</h2>
          <button
            className="modal-close-btn"
            onClick={() => {
              setIsEditing(false);
              setUsersToRemove(new Set());
              setShowMultiUserModal(false);
              onClose();
            }}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {/* ========== MODAL BODY (2 CỘT) ========== */}
        <div
          className="modal-body"
          style={{
            display: "flex",
            maxHeight: "calc(80vh - 150px)",
            overflowY: "auto",
          }}
        >
          {/* --- Cột Trái: Thông tin chi tiết --- */}
          <div style={{ flex: 1, marginRight: "20px" }}>
            {[
              { label: "Mã Bộ phận", key: "departmentCode", type: "text" },
              { label: "Tên Bộ phận", key: "name", type: "text" },
              { label: "Ngày thành lập", key: "establishedDate", type: "date" },
              { label: "Mô tả", key: "description", type: "textarea" },
            ].map(({ label, key, type }) => (
              <div
                className={isEditing ? "form-group" : "detail-group"}
                key={key}
              >
                <label>{label}</label>
                {isEditing ? (
                  type === "textarea" ? (
                    <textarea
                      name={key}
                      value={form[key]}
                      onChange={handleChange}
                    />
                  ) : (
                    <input
                      name={key}
                      type={type}
                      value={form[key]}
                      onChange={handleChange}
                    />
                  )
                ) : (
                  <p className="text-display">
                    {form[key] || "Chưa có thông tin"}
                  </p>
                )}
              </div>
            ))}

            {/* Trường Giám đốc bộ phận đặc biệt */}
            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Giám đốc bộ phận</label>
              <button
                className={`btn-select-department-head ${
                  selectedDepartmentHead ? "selected-user" : ""
                }`}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (isEditing) openModalSelectedDepartmentHead();
                }}
                disabled={!isEditing}
              >
                {selectedDepartmentHead ? (
                  <>
                    <img
                      src={selectedDepartmentHead.avatarUrl}
                      alt={selectedDepartmentHead.fullName}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleZoomImage(selectedDepartmentHead.avatarUrl);
                      }}
                      style={{ cursor: "zoom-in" }}
                      className="btn-select-avatar"
                    />
                    <span className="btn-select-name">
                      {selectedDepartmentHead.fullName}
                    </span>
                  </>
                ) : (
                  "Chọn Giám đốc bộ phận"
                )}
              </button>
            </div>
          </div>

          {/* --- Cột Phải: Danh sách nhân sự --- */}
          <div style={{ flex: 1 }}>
            <div className="detail-group">
              <label>Nhân sự</label>
              {isEditing && (
                <button
                  className={`btn-select-department-head ${
                    departmentUsers.length > 0 ? "selected-user" : ""
                  }`}
                  type="button"
                  style={{ marginTop: "10px", marginBottom: "15px" }}
                  onClick={(e) => {
                    e.preventDefault();
                    setShowMultiUserModal(true);
                  }}
                >
                  {departmentUsers.length > 0
                    ? `Chỉnh sửa (${departmentUsers.length} người)`
                    : "Chọn nhân sự"}
                </button>
              )}

              <div className="department-user-list">
                {departmentUsers.length > 0 ? (
                  departmentUsers.map((user) => {
                    const isMarkedForRemoval = usersToRemove.has(user.userId);
                    return (
                      <div
                        key={user.userId}
                        className={`user-card-item ${
                          isMarkedForRemoval ? "marked-for-removal" : ""
                        }`}
                      >
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="user-card-avatar"
                        />
                        <div className="user-card-info">
                          <div className="user-card-name">{user.fullName}</div>
                          <div className="user-card-username">
                            @{user.username}
                          </div>
                          <div className="user-card-roles">
                            {(user.roles || []).map((r) => (
                              <span key={r} className="role-tag">
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>
                        {isEditing ? (
                          <button
                            className={`user-card-action-btn ${
                              isMarkedForRemoval ? "btn-revert" : "btn-remove"
                            }`}
                            type="button"
                            onClick={() => handleRemoveUser(user.userId)}
                            title={
                              isMarkedForRemoval
                                ? "Hoàn tác"
                                : "Xóa nhân sự này"
                            }
                          >
                            <FontAwesomeIcon
                              icon={isMarkedForRemoval ? faUndo : faTrashAlt}
                            />
                          </button>
                        ) : (
                          <>
                            {currentPermission?.USER?.canView && (
                              <button
                                className="user-card-action-btn btn-view"
                                type="button"
                                onClick={() =>
                                  window.open(
                                    `/manage/user/profile/${user.userId}`,
                                    "_blank",
                                    "noopener,noreferrer"
                                  )
                                }
                                title="Xem chi tiết nhân sự"
                              >
                                <FontAwesomeIcon icon={faEye} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="empty-list-message">
                    <p>Chưa có nhân sự nào trong bộ phận này.</p>
                    {isEditing && (
                      <small>Nhấn "Chỉnh sửa" để thêm nhân sự.</small>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ========== MODAL FOOTER (ACTIONS) ========== */}
        <div className="modal-department-buttons">
          {isEditing ? (
            <>
              <button
                className="btn btn-danger"
                type="button"
                onClick={handleCancel}
              >
                <FontAwesomeIcon icon={faTimes} /> Hủy
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={handleSave}
              >
                <FontAwesomeIcon icon={faSave} /> Lưu
              </button>
            </>
          ) : (
            <>
              {currentPermission?.DEPARTMENT?.canUpdate && (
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

      {/* Component MultiUserSearch vẫn được giữ nguyên */}
      <MultiUserSearch
        show={showMultiUserModal}
        onClose={() => setShowMultiUserModal(false)}
        onConfirm={handleConfirmUsersForDepartment}
        selectedUsers={departmentUsers.filter(
          (user) => !usersToRemove.has(user.userId)
        )}
        accessToken={accessToken}
        API_BACK={API_BACK}
        disableRoleSelection={true}
      />
    </div>,
    document.getElementById("modal-root")
  );
};

export default ModalDepartmentDetail;
