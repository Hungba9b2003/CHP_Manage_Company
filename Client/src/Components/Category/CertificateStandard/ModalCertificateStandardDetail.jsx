import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faSave,
  faBan,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";
import Select from "react-select"; // Import react-select

const typeOptions = [
  { value: "BACHELORS", label: "Cử nhân (Bachelors)" },
  { value: "MASTERS", label: "Thạc sĩ (Masters)" },
  { value: "PHD", label: "Tiến sĩ (PhD)" },
  { value: "ENGINEER", label: "Kỹ sư (Engineer)" },
  { value: "OTHER", label: "Khác (Other)" },
];

const formatDateTimeForDisplay = (dt) =>
  !dt
    ? "Không rõ"
    : `${String(dt[3]).padStart(2, "0")}:${String(dt[4]).padStart(
        2,
        "0"
      )} ${String(dt[2]).padStart(2, "0")}/${String(dt[1]).padStart(2, "0")}/${
        dt[0]
      }`;

export default function ModalCertificateTemplateDetail({
  show,
  id,
  onClose,
  onSuccess,
  API_BACK,
  accessToken,
  canEdit = false,
}) {
  const [template, setTemplate] = useState(null);
  const [formData, setFormData] = useState({});
  const [skills, setSkills] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (show && id) {
      const fetchDetails = async () => {
        setLoading(true);
        setIsEditing(false);
        try {
          // Lấy chi tiết template
          const templateRes = await axios.get(
            `${API_BACK}/certificate-standards/${id}`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          // Lấy danh sách skills
          const skillsRes = await axios.get(`${API_BACK}/skills`, {
            headers: { Authorization: `Bearer ${accessToken}` },
            params: { size: 10000 },
          });

          if (templateRes.data.success) {
            setTemplate(templateRes.data.data);
            setFormData({
              ...templateRes.data.data,
              validatedSkillIds:
                templateRes.data.data.validatedSkills.map(
                  (skill) => skill.id
                ) || [],
            });
          }
          if (skillsRes.data.success) {
            setSkills(
              skillsRes.data.data.data.map((skill) => ({
                value: skill.id,
                label: skill.name,
              }))
            );
          }
        } catch (error) {
          toast.error("Lỗi khi tải chi tiết.");
          onClose();
        } finally {
          setLoading(false);
        }
      };
      fetchDetails();
    }
  }, [show, id, API_BACK, accessToken]);

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleSkillChange = (selected) =>
    setFormData((prev) => ({
      ...prev,
      validatedSkillIds: selected ? selected.map((s) => s.value) : [],
    }));

  const handleSave = async () => {
    if (!formData.name || !formData.issuingOrganization) {
      toast.error("Tên chuẩn và Tổ chức cấp không được để trống.");
      return;
    }
    const updatedData = {
      name: formData.name,
      description: formData.description || "",
      issuingOrganization: formData.issuingOrganization,
      type: formData.type,
      validatedSkillIds: formData.validatedSkillIds || [],
    };

    // Tạo một đối tượng gốc để so sánh, chỉ lấy các trường tương ứng
    const originalData = {
      name: template.name,
      description: template.description || "",
      issuingOrganization: template.issuingOrganization,
      type: template.type,
      validatedSkillIds: template.validatedSkills.map((s) => s.id) || [],
    };

    // Sử dụng hàm so sánh đối tượng sâu (deep comparison)
    if (JSON.stringify(updatedData) === JSON.stringify(originalData)) {
      toast.info("Không có thay đổi nào để lưu.");
      return;
    }
    const confirm = window.confirm("Bạn có chắc chắn muốn lưu thay đổi không?");
    if (!confirm) return;
    setIsSubmitting(true);
    try {
      await axios.put(`${API_BACK}/certificate-standards/${id}`, updatedData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        params: { standardId: id },
      });
      toast.success("Cập nhật thành công!");
      onSuccess();
      // onClose();
    } catch (error) {
      let errorMessage = "Cập nhật thất bại.";
      const responseData = error?.response?.data;
      if (responseData) {
        errorMessage = responseData.message || errorMessage;
        const validationErrors = responseData.data;
        if (
          validationErrors &&
          typeof validationErrors === "object" &&
          Object.keys(validationErrors).length > 0
        ) {
          const firstError = Object.values(validationErrors)[0];
          errorMessage += `: ${firstError}`;
        }
      }
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Tìm các object skill đầy đủ dựa trên ID để hiển thị
  const selectedSkillObjects =
    formData.validatedSkillIds
      ?.map((id) => skills.find((s) => s.value === id))
      .filter(Boolean) || [];

  if (!show) return null;

  return createPortal(
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "600px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>
            {isEditing ? "Chỉnh sửa" : "Chi tiết"} chuẩn chứng chỉ
          </h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        {loading ? (
          <div className="spinner-container">
            <div className="spinner"></div>
          </div>
        ) : (
          template && (
            <div className="modal-body">
              {/* ... Các trường input/textarea tương tự modal Add ... */}
              <div className="form-group">
                <label>Tên chuẩn (*)</label>
                <textarea
                  name="name"
                  value={isEditing ? formData.name : template.name}
                  onChange={handleChange}
                  style={{
                    overflow: "auto",
                    resize: "auto",
                  }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  rows={2}
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Tổ chức cấp (*)</label>
                <textarea
                  style={{
                    overflow: "auto",
                    resize: "auto",
                  }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  name="issuingOrganization"
                  value={
                    isEditing
                      ? formData.issuingOrganization
                      : template.issuingOrganization
                  }
                  onChange={handleChange}
                  type="text"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Loại</label>
                {isEditing ? (
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                  >
                    {typeOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={
                      typeOptions.find((o) => o.value === template.type)
                        ?.label || ""
                    }
                    readOnly
                  />
                )}
              </div>
              <div className="form-group">
                <label>Kỹ năng được xác thực</label>
                {isEditing ? (
                  <Select
                    isMulti
                    value={selectedSkillObjects}
                    options={skills}
                    onChange={handleSkillChange}
                  />
                ) : (
                  <input
                    type="text"
                    value={
                      selectedSkillObjects.map((s) => s.label).join(", ") ||
                      "Không có"
                    }
                    readOnly
                  />
                )}
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  name="description"
                  value={
                    isEditing ? formData.description : template.description
                  }
                  onChange={handleChange}
                  style={{
                    overflow: "auto",
                    resize: "none",
                  }}
                  placeholder="Nhập mô tả vai trò"
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  rows={3}
                  readOnly={!isEditing}
                ></textarea>
              </div>
              {!isEditing && (
                <>
                  <hr />
                  <div className="form-group-viewonly">
                    <label>Tạo bởi:&nbsp;</label>
                    <span>
                      {template.createdBy} lúc{" "}
                      {formatDateTimeForDisplay(template.createdAt)}
                    </span>
                  </div>
                  <div className="form-group-viewonly">
                    <label>Cập nhật bởi:&nbsp;</label>
                    <span>
                      {template.updatedBy} lúc{" "}
                      {formatDateTimeForDisplay(template.updatedAt)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )
        )}
        <div
          className="actions sticky-actions"
          style={{ justifyContent: "flex-end" }}
        >
          Hủy
          {isEditing ? (
            <>
              <button
                className="btn btn-danger"
                onClick={() => setIsEditing(false)}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={isSubmitting}
              >
                <FontAwesomeIcon icon={faSave} />{" "}
                {isSubmitting ? "Đang lưu..." : "Lưu"}
              </button>
            </>
          ) : (
            canEdit && (
              <button
                className="btn btn-primary"
                onClick={() => setIsEditing(true)}
              >
                <FontAwesomeIcon icon={faPenToSquare} /> Chỉnh sửa
              </button>
            )
          )}
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
