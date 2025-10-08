// src/Components/Request/PayloadDetails/PayloadCompanyDetail.jsx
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

const PayloadCompanyDetail = React.forwardRef(({
  id,
  API_BACK,
  accessToken,
  initialPayload,
  isEditing,
  onSaveSuccess,
}, ref) => {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedDirectorUser, setSelectedDirectorUser] = useState(null);
  const [showDirectorSearch, setShowDirectorSearch] = useState(false);
  const defaultLogoPath = defaultImage;

  const handleZoomImage = useCallback((imageUrl) => {
    if (imageUrl) window.open(imageUrl, '_blank');
  }, []);

  // Removed fetchUserNameById as it's no longer needed for this specific use case
  // The director's info is now directly in the payload.

  const parseDateToArray = (dateString) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return [year, month, day];
  };

  const formatDateDisplay = (raw) => {
    if (!raw) return "—";
    let yyyy, mm, dd;
    if (Array.isArray(raw) && raw.length >= 3) {
      [yyyy, mm, dd] = raw;
    } else if (typeof raw === "string" && raw.includes("-")) {
      [yyyy, mm, dd] = raw.slice(0, 10).split("-");
    } else {
      return "—";
    }
    return `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")}/${yyyy}`;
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
      payload_company_name: parsedPayload.name || "",
      payload_company_taxCode: parsedPayload.taxCode || "",
      payload_company_address: parsedPayload.address || "",
      payload_company_phone: parsedPayload.phone || "",
      payload_company_email: parsedPayload.email || "",
      payload_company_representativeName: parsedPayload.representativeName || "",
      payload_company_establishedDate: parsedPayload.establishedDate ? `${parsedPayload.establishedDate[0]}-${String(parsedPayload.establishedDate[1]).padStart(2, "0")}-${String(parsedPayload.establishedDate[2]).padStart(2, "0")}` : "",
      payload_company_industry: parsedPayload.industry || "",
      payload_company_website: parsedPayload.website || "",
      payload_company_directorId: parsedPayload.directorId || "", // Keep for form state if needed for submission
    });

    // Check for the director object in the payload and set state
    if (parsedPayload.director) {
      setSelectedDirectorUser({
        userId: parsedPayload.director.userId,
        fullName: parsedPayload.director.fullName,
        avatarUrl: parsedPayload.director.avatarUrl
      });
    } else {
      setSelectedDirectorUser(null);
    }

  }, [initialPayload]); // Remove fetchUserNameById from dependency array

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  useImperativeHandle(ref, () => ({
    handleSave: async () => {
      setLoading(true);
      try {
        const payloadObject = {
          name: form.payload_company_name,
          taxCode: form.payload_company_taxCode,
          address: form.payload_company_address,
          phone: form.payload_company_phone,
          email: form.payload_company_email,
          representativeName: form.payload_company_representativeName,
          establishedDate: parseDateToArray(form.payload_company_establishedDate),
          industry: form.payload_company_industry,
          website: form.payload_company_website,
          // Đảm bảo cả director object và directorId được gửi đi
          director: selectedDirectorUser ? selectedDirectorUser : null,
          directorId: selectedDirectorUser ? selectedDirectorUser.userId : null,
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
        payload_company_name: parsedPayload.name || "",
        payload_company_taxCode: parsedPayload.taxCode || "",
        payload_company_address: parsedPayload.address || "",
        payload_company_phone: parsedPayload.phone || "",
        payload_company_email: parsedPayload.email || "",
        payload_company_representativeName: parsedPayload.representativeName || "",
        payload_company_establishedDate: parsedPayload.establishedDate ? `${parsedPayload.establishedDate[0]}-${String(parsedPayload.establishedDate[1]).padStart(2, "0")}-${String(parsedPayload.establishedDate[2]).padStart(2, "0")}` : "",
        payload_company_industry: parsedPayload.industry || "",
        payload_company_website: parsedPayload.website || "",
        payload_company_directorId: parsedPayload.directorId || "",
      });

      // Handle director object when canceling edit
      if (parsedPayload.director) {
        setSelectedDirectorUser({
          userId: parsedPayload.director.userId,
          fullName: parsedPayload.director.fullName,
          avatarUrl: parsedPayload.director.avatarUrl
        });
      } else {
        setSelectedDirectorUser(null);
      }
      setShowDirectorSearch(false);
    }
  }));

  const renderUserSelectionField = (label, selectedUser) => (
    <div className="form-group">
      <label className="form-label">{label}:</label>
      {isEditing ? (
        <button
          className={`btn-select-department-head ${selectedUser ? "selected-user" : ""}`}
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowDirectorSearch(true);
          }}
          // Dùng style inline để có giao diện giống input hơn
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            padding: '8px 12px',
            fontSize: '1rem',
            lineHeight: '1.5',
            color: '#495057',
            backgroundColor: '#fff',
            border: '1px solid #ced4da',
            borderRadius: '0.25rem',
            textAlign: 'left',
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
                style={{ width: '24px', height: '24px', borderRadius: '50%', marginRight: '8px', objectFit: 'cover' }}
              />
              <span className="btn-select-name">{selectedUser.fullName}</span>
            </>
          ) : (
            <span style={{ color: '#6c757d' }}>{`Chọn ${label.toLowerCase()}`}</span>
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
        show={showDirectorSearch}
        onClose={() => setShowDirectorSearch(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
        onSelectUser={(user) => {
          setSelectedDirectorUser(user);
          setForm((prev) => ({ ...prev, payload_company_directorId: user.userId }));
          setShowDirectorSearch(false);
        }}
      />
    </div>
  );

  return (
    <div className="modal-payload-box-wrapper">
      <h4 className="payload-box-title">Chi tiết công ty mới</h4>
      <div className="payload-fields-container project-detail-grid">
        <Field label="Tên công ty" name="payload_company_name" value={form.payload_company_name} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Mã số thuế" name="payload_company_taxCode" value={form.payload_company_taxCode} onChange={handleChange} readOnly={!isEditing} />
        {renderUserSelectionField("Giám đốc", selectedDirectorUser)}
        <Field label="Người đại diện" name="payload_company_representativeName" value={form.payload_company_representativeName} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Địa chỉ" name="payload_company_address" value={form.payload_company_address} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Email" name="payload_company_email" value={form.payload_company_email} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Website" name="payload_company_website" value={form.payload_company_website} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Số điện thoại" name="payload_company_phone" value={form.payload_company_phone} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Loại hình doanh nghiệp" name="payload_company_industry" value={form.payload_company_industry} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Ngày thành lập" name="payload_company_establishedDate" type="date" value={form.payload_company_establishedDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_company_establishedDate))} />
      </div>
    </div>
  );
});

export default PayloadCompanyDetail;