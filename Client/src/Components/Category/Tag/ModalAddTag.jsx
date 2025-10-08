import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";

export default function ModalAddTag({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
  initialTagName = "", // Thêm prop này
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const initialState = { name: initialTagName, description: "" };
  const [newTag, setNewTag] = useState(initialState);

  useEffect(() => {
    if (show) {
      setNewTag({ ...initialState, name: initialTagName });
    }
  }, [show, initialTagName]); // Thêm initialTagName vào dependency array

  const validateForm = () => {
    if (!newTag.name) {
      toast.error("Vui lòng điền tên thẻ.");
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewTag((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const res = await axios.post(`${API_BACK}/certificate-tags`, newTag, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });
      toast.success("Tạo thẻ thành công!");
      // Truyền tag vừa tạo về component cha
      onCreate(res.data.data);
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
      <div className="modal-content" style={{ maxWidth: "500px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>Tạo thẻ chứng chỉ mới</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Tên thẻ (*)</label>
            <textarea
              name="name"
              value={newTag.name}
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
              placeholder="Nhập tên thẻ"
            />
          </div>
          <div className="form-group">
            <label>Mô tả</label>
            <textarea
              name="description"
              value={newTag.description}
              onChange={handleChange}
              style={{
                overflow: "auto",
                resize: "auto",
              }}
              onInput={(e) => {
                e.target.style.height = "auto";
                e.target.style.height = e.target.scrollHeight + "px";
              }}
              rows={3}
              placeholder="Nhập mô tả"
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
            {isSubmitting ? "Đang lưu..." : "Tạo thẻ"}
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
