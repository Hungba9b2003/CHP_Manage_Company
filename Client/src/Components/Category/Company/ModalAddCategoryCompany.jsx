import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";

export default function AddCategoryCompanyModal({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
  initialCompanyName = "",
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState = {
    companyName: initialCompanyName,
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    startDate: "",
    endDate: "",
  };

  const [newCategory, setNewCategory] = useState(initialState);

  useEffect(() => {
    if (show) {
      setNewCategory({ ...initialState, companyName: initialCompanyName });
    }
  }, [show, initialCompanyName]);

  const validateForm = () => {
    if (!newCategory.companyName) {
      toast.error("Vui lòng điền tên công ty.");
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewCategory((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);

    const payload = {
      ...newCategory,
    };

    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo danh mục công ty này không?"
    );
    if (!confirm) {
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await axios.post(`${API_BACK}/company-categories`, payload, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (res.data.success) {
        toast.success("Tạo danh mục thành công!");
        onCreate(res.data.data);
      } else {
        toast.error(res.data.message || "Có lỗi xảy ra khi tạo danh mục.");
      }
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
      <div className="modal-content fixed-layout" style={{ maxWidth: "800px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>Tạo danh mục công ty</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body" style={{ display: "flex", gap: "20px" }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: "15px",
            }}
          >
            <div className="form-group">
              <label>Tên công ty (*)</label>
              <textarea
                name="companyName"
                value={newCategory.companyName}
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
                placeholder="Nhập tên công ty"
              />
            </div>
            <div className="form-group">
              <label>Người liên hệ</label>
              <input
                name="contactPerson"
                value={newCategory.contactPerson}
                onChange={handleChange}
                type="text"
                placeholder="Nhập tên người liên hệ"
              />
            </div>
            <div className="form-group">
              <label>Ngày thành lập</label>
              <input
                type="date"
                name="startDate"
                value={newCategory.startDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: "15px",
            }}
          >
            <div className="form-group">
              <label>Email liên hệ</label>
              <input
                name="contactEmail"
                value={newCategory.contactEmail}
                onChange={handleChange}
                type="email"
                placeholder="Nhập email"
              />
            </div>

            <div className="form-group">
              <label>Số điện thoại</label>
              <input
                name="contactPhone"
                value={newCategory.contactPhone}
                onChange={handleChange}
                type="tel"
                placeholder="Nhập số điện thoại"
              />
            </div>
            <div className="form-group">
              <label>Ngày giải thể</label>
              <input
                type="date"
                name="endDate"
                value={newCategory.endDate}
                onChange={handleChange}
              />
            </div>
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
            <FontAwesomeIcon icon={faSave} />
            {isSubmitting ? "Đang lưu..." : "Tạo danh mục"}
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
