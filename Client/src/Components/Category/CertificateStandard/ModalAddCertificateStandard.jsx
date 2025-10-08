import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";
import Select from "react-select"; // Import react-select

// Giả sử có các loại bằng cấp này
const typeOptions = [
  { value: "BACHELORS", label: "Cử nhân (Bachelors)" },
  { value: "MASTERS", label: "Thạc sĩ (Masters)" },
  { value: "PHD", label: "Tiến sĩ (PhD)" },
  { value: "ENGINEER", label: "Kỹ sư (Engineer)" },
  { value: "OTHER", label: "Khác (Other)" },
];
export default function ModalAddCertificateTemplate({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skills, setSkills] = useState([]); // State để lưu danh sách kỹ năng

  const initialState = {
    name: "",
    description: "",
    issuingOrganization: "",
    type: "BACHELORS",
    validatedSkillIds: [],
  };
  const [newTemplate, setNewTemplate] = useState(initialState);

  // Fetch danh sách kỹ năng khi modal mở
  useEffect(() => {
    if (show) {
      const fetchSkills = async () => {
        try {
          // Giả sử đây là endpoint lấy tất cả kỹ năng
          const res = await axios.get(`${API_BACK}/skills`, {
            headers: { Authorization: `Bearer ${accessToken}` },
            params: { size: 10000 },
          });
          if (res.data.success) {
            const skillOptions = res.data.data.data.map((skill) => ({
              value: skill.id,
              label: skill.name,
            }));
            setSkills(skillOptions);
          }
        } catch (error) {
          console.error("Lỗi khi tải danh sách kỹ năng:", error);
        }
      };
      fetchSkills();
      setNewTemplate(initialState);
    }
  }, [show, API_BACK, accessToken]);

  const validateForm = () => {
    if (!newTemplate.name || !newTemplate.issuingOrganization) {
      toast.error("Vui lòng điền Tên chuẩn và Tổ chức cấp.");
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewTemplate((prev) => ({ ...prev, [name]: value }));
  };

  const handleSkillChange = (selectedOptions) => {
    const skillIds = selectedOptions
      ? selectedOptions.map((option) => option.value)
      : [];
    setNewTemplate((prev) => ({ ...prev, validatedSkillIds: skillIds }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo chuẩn chứng chỉ này không?"
    );
    if (!confirm) {
      setIsSubmitting(false);
      return;
    }
    try {
      await axios.post(`${API_BACK}/certificate-standards`, newTemplate, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });
      toast.success("Tạo chuẩn chứng chỉ thành công!");
      onCreate();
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

  if (!show) return null;

  return createPortal(
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "600px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>Tạo chuẩn chứng chỉ mới</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Tên chuẩn chứng chỉ (*)</label>
            <textarea
              style={{
                overflow: "auto",
                resize: "auto",
              }}
              onInput={(e) => {
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              rows={2}
              name="name"
              value={newTemplate.name}
              onChange={handleChange}
              type="text"
              placeholder="VD: Bằng kỹ sư CNTT"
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
              value={newTemplate.issuingOrganization}
              onChange={handleChange}
              type="text"
              placeholder="VD: Đại học Bách Khoa Hà Nội"
            />
          </div>
          <div className="form-group">
            <label>Loại</label>
            <select
              name="type"
              value={newTemplate.type}
              onChange={handleChange}
            >
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Kỹ năng được xác thực</label>
            <Select
              isMulti
              name="validatedSkillIds"
              options={skills}
              className="basic-multi-select"
              classNamePrefix="select"
              placeholder="Chọn các kỹ năng..."
              onChange={handleSkillChange}
            />
          </div>
          <div className="form-group">
            <label>Mô tả</label>
            <textarea
              name="description"
              value={newTemplate.description}
              onChange={handleChange}
              rows="3"
              style={{
                overflow: "hidden",
                height: "auto",
              }}
              onInput={(e) => {
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              placeholder="Nhập mô tả chi tiết"
            ></textarea>
          </div>
        </div>
        <div className="actions sticky-actions">
          <button className="btn btn-danger" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} /> Hủy
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            <FontAwesomeIcon icon={faSave} />{" "}
            {isSubmitting ? "Đang lưu..." : "Tạo chuẩn"}
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
