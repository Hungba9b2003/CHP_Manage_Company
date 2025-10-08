import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";

export default function ModalAddCategoryProject({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
  initialProjectName = "", // Thêm prop này để nhận tên dự án ban đầu
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState = {
    projectName: initialProjectName, // Sử dụng giá trị từ prop
    constructionLevel: 0,
    projectType: "",
    description: "",
  };

  const [newCategory, setNewCategory] = useState(initialState);

  // Cập nhật state khi modal được mở và prop initialProjectName thay đổi
  useEffect(() => {
    if (show) {
      setNewCategory({ ...initialState, projectName: initialProjectName });
    }
  }, [show, initialProjectName]);

  const validateForm = () => {
    if (!newCategory.projectName) {
      toast.error("Vui lòng điền tên danh mục dự án.");
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setNewCategory((prev) => ({
      ...prev,
      [name]: type === "number" ? parseInt(value, 10) : value,
    }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo danh mục dự án này không?"
    );
    if (!confirm) {
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await axios.post(
        `${API_BACK}/project-categories`,
        newCategory,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (res.data.success) {
        toast.success("Tạo danh mục dự án thành công!");
        // Truyền thông tin dự án vừa tạo về component cha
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
      <div className="modal-content" style={{ maxWidth: "600px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>Tạo danh mục dự án</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label>Tên danh mục dự án (*)</label>
            <textarea
              name="projectName"
              value={newCategory.projectName}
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
              placeholder="Nhập tên danh mục"
            />
          </div>
          <div className="form-group">
            <label>Loại dự án</label>
            <input
              name="projectType"
              value={newCategory.projectType}
              onChange={handleChange}
              type="text"
              placeholder="Nhập loại dự án (VD: SEP490)"
            />
          </div>
          <div className="form-group">
            <label>Cấp độ xây dựng</label>
            <input
              name="constructionLevel"
              value={newCategory.constructionLevel}
              onChange={handleChange}
              type="number"
            />
          </div>
          <div className="form-group">
            <label>Mô tả</label>
            <textarea
              name="description"
              value={newCategory.description}
              onChange={handleChange}
              style={{
                overflow: "auto",
                resize: "none",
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
            <FontAwesomeIcon icon={faSave} />
            {isSubmitting ? "Đang lưu..." : "Tạo danh mục"}
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
