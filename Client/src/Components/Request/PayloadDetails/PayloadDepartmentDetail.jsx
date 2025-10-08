// src/Components/Request/PayloadDetails/PayloadDepartmentDetail.jsx
import React, { useState, useEffect, useCallback, memo, useImperativeHandle } from "react";
import axios from "axios";
import UserSearchModal from "../../UserSearch";

import defaultImage from '../../../assets/user/avatar/imageDefault.jpg';
import { toast } from "react-toastify";

const Field = memo(({ label, name, value, onChange, type = "text", readOnly = false, isRequired = false, displayValue = null, children }) => {
  const inputType = type === "date" ? "date" : type;
  const displayedVal = displayValue !== null ? displayValue : (value !== null && value !== undefined && value !== "" ? String(value) : "—");

  return (
    <div className="form-group">
      <label className="form-label">
        {label}:
        {isRequired && <span style={{ color: "red" }}>*</span>}
      </label>
      {readOnly ? (
        <p className="form-static">{displayedVal}</p>
      ) : (
        type === "textarea" ? (
          <textarea
            className="form-control"
            name={name}
            value={value || ""}
            onChange={onChange}
            rows={3}
            style={{ overflow: "hidden", resize: "vertical" }}
          />
        ) : (
          <input
            type={inputType}
            className="form-control"
            name={name}
            value={type === "date" && value ? value.slice(0, 10) : value || ""}
            onChange={onChange}
          />
        )
      )}
    </div>
  );
});

const PayloadDepartmentDetail = React.forwardRef(({
  id,
  API_BACK,
  accessToken,
  initialPayload,
  isEditing,
  onSaveSuccess,
}, ref) => {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedDepartmentHeadUser, setSelectedDepartmentHeadUser] = useState(null);
  const [showDepartmentHeadSearch, setShowDepartmentHeadSearch] = useState(false);
  const defaultLogoPath = defaultImage;

  const handleZoomImage = useCallback((imageUrl) => {
    if (imageUrl) window.open(imageUrl, '_blank');
  }, []);

  const formatDateDisplay = (raw) => {
    if (!raw) return "—";
    let yyyy, mm, dd;
    if (Array.isArray(raw) && raw.length >= 3) {
      yyyy = raw?.[0];
      mm = String(raw?.[1]).padStart(2, "0");
      dd = String(raw?.[2]).padStart(2, "0");
    } else if (typeof raw === "string" && raw.includes("-")) {
      const parts = raw.slice(0, 10).split("-");
      yyyy = parts?.[0];
      mm = parts?.[1];
      dd = parts?.[2];
    } else {
      return "—";
    }
    return `${dd}/${mm}/${yyyy}`;
  };

  const parseDateToArray = (dateString) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return [year, month, day];
  };

  useEffect(() => {
    let parsedPayload = {};
    try {
      if (typeof initialPayload === 'string') {
        parsedPayload = JSON.parse(initialPayload);
      } else if (typeof initialPayload === 'object') {
        parsedPayload = initialPayload;
      }
    } catch (e) {
      console.warn("Payload is not valid JSON string or object.");
    }

    setForm({
      payload_department_name: parsedPayload.name || "",
      payload_department_description: parsedPayload.description || "",
      payload_department_departmentCode: parsedPayload.departmentCode || "",
      payload_department_establishedDate: parsedPayload.establishedDate ? `${parsedPayload.establishedDate?.[0]}-${String(parsedPayload.establishedDate?.[1]).padStart(2, "0")}-${String(parsedPayload.establishedDate?.[2]).padStart(2, "0")}` : "",
      payload_department_departmentHeadId: parsedPayload.departmentHeadId || "",
    });

    if (parsedPayload.departmentHead && parsedPayload.departmentHead.userId) {
      setSelectedDepartmentHeadUser({
        userId: parsedPayload.departmentHead.userId,
        fullName: parsedPayload.departmentHead.fullName || parsedPayload.departmentHead.username,
        avatarUrl: parsedPayload.departmentHead.avatarUrl
      });
    } else {
      setSelectedDepartmentHeadUser(null);
    }
  }, [initialPayload]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  useImperativeHandle(ref, () => ({
    handleSave: async () => {
      setLoading(true);
      try {
        const payloadObject = {
          name: form.payload_department_name,
          description: form.payload_department_description,
          departmentCode: form.payload_department_departmentCode,
          establishedDate: parseDateToArray(form.payload_department_establishedDate),
          // SỬA ĐỔI: Thêm đối tượng departmentHead vào payload trước khi gửi đi
          departmentHead: selectedDepartmentHeadUser ? selectedDepartmentHeadUser : null,
          departmentHeadId: selectedDepartmentHeadUser ? selectedDepartmentHeadUser.userId : null,
        };

        const payloadJsonString = JSON.stringify(payloadObject);
        const updateData = { payload: payloadJsonString };

        await axios.put(`${API_BACK}/api/approvals/${id}`, updateData, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        toast.success("Cập nhật yêu cầu thành công!");
        onSaveSuccess?.();
      } catch (err) {
        console.error("Lỗi khi lưu yêu cầu:", err);
        toast.error("Đã xảy ra lỗi khi lưu yêu cầu. Vui lòng thử lại.");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    handleCancelEdit: async () => {
      let parsedPayload = {};
      try {
        if (typeof initialPayload === 'string') {
          parsedPayload = JSON.parse(initialPayload);
        } else if (typeof initialPayload === 'object') {
          parsedPayload = initialPayload;
        }
      } catch (e) {
        console.warn("Original payload not valid JSON.");
      }
      setForm({
        payload_department_name: parsedPayload.name || "",
        payload_department_description: parsedPayload.description || "",
        payload_department_departmentCode: parsedPayload.departmentCode || "",
        payload_department_establishedDate: parsedPayload.establishedDate ? `${parsedPayload.establishedDate?.[0]}-${String(parsedPayload.establishedDate?.[1]).padStart(2, "0")}-${String(parsedPayload.establishedDate?.[2]).padStart(2, "0")}` : "",
        payload_department_departmentHeadId: parsedPayload.departmentHeadId || "",
      });

      if (parsedPayload.departmentHead && parsedPayload.departmentHead.userId) {
        setSelectedDepartmentHeadUser({
          userId: parsedPayload.departmentHead.userId,
          fullName: parsedPayload.departmentHead.fullName || parsedPayload.departmentHead.username,
          avatarUrl: parsedPayload.departmentHead.avatarUrl
        });
      } else {
        setSelectedDepartmentHeadUser(null);
      }
      setShowDepartmentHeadSearch(false);
    }
  }));

  const renderUserSelectionField = (label, selectedUser) => (
    <div className="form-group">
      <label className="form-label">{label}:</label>
      {isEditing ? (
        // Ở chế độ chỉnh sửa, hiển thị nút chọn
        <button
          className={`btn-select-department-head ${selectedUser ? "selected-user" : ""}`}
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowDepartmentHeadSearch(true);
          }}
          style={{
            backgroundColor: selectedUser ? 'white' : 'initial', // Đặt màu nền thành trắng khi có người dùng được chọn
            cursor: 'pointer',
          }}
        >
          {selectedUser ? (
            <>
              <img
                src={selectedUser.avatarUrl || defaultLogoPath}
                alt={selectedUser.fullName}
                className="btn-select-avatar"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomImage(selectedUser.avatarUrl || defaultLogoPath);
                }}
              />
              <span className="btn-select-name">{selectedUser.fullName}</span>
            </>
          ) : (
            `Chọn ${label.toLowerCase()}`
          )}
        </button>
      ) : (
        // Ở chế độ xem, chỉ hiển thị thông tin tĩnh
        <div className="form-static">
          {selectedUser ? (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img
                src={selectedUser.avatarUrl || defaultLogoPath}
                alt={selectedUser.fullName}
                style={{ width: '24px', height: '24px', borderRadius: '50%', marginRight: '8px', objectFit: 'cover' }}
              />
              <span>{selectedUser.fullName}</span>
            </div>
          ) : (
            <span>—</span>
          )}
        </div>
      )}

      <UserSearchModal
        show={showDepartmentHeadSearch}
        onClose={() => setShowDepartmentHeadSearch(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
        onSelectUser={(user) => {
          setSelectedDepartmentHeadUser(user);
          setForm((prev) => ({ ...prev, payload_department_departmentHeadId: user.userId }));
          setShowDepartmentHeadSearch(false);
        }}
      />
    </div>
  );

  return (
    <div className="modal-payload-box-wrapper">
      <h4 className="payload-box-title">Chi tiết bộ phận mới</h4>
      <div className="payload-fields-container project-detail-grid">
        <Field label="Tên bộ phận" name="payload_department_name" value={form.payload_department_name} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Mã bộ phận" name="payload_department_departmentCode" value={form.payload_department_departmentCode} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Ngày thành lập" name="payload_department_establishedDate" type="date" value={form.payload_department_establishedDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_department_establishedDate))} />
        {renderUserSelectionField("Giám đốc bộ phận", selectedDepartmentHeadUser)}
        <Field label="Mô tả bộ phận" name="payload_department_description" value={form.payload_department_description} onChange={handleChange} readOnly={!isEditing} type="textarea" />
      </div>
    </div>
  );
});

export default PayloadDepartmentDetail;