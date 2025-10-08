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

const formatDateTimeForDisplay = (dateTimeArray) => {
  if (!dateTimeArray || dateTimeArray.length < 6) return "Không rõ";
  const [year, month, day, hour, minute] = dateTimeArray;
  const fDate = `${String(day).padStart(2, "0")}/${String(month).padStart(
    2,
    "0"
  )}/${year}`;
  const fTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(
    2,
    "0"
  )}`;
  return `${fTime} ${fDate}`;
};

// Hàm so sánh hai object một cách đơn giản
const areObjectsEqual = (obj1, obj2) => {
  if (!obj1 || !obj2) return false;
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) {
    return false;
  }

  for (const key of keys1) {
    if (obj1[key] !== obj2[key]) {
      return false;
    }
  }
  return true;
};

export default function ModalCategoryProjectDetail({
  show,
  id,
  onClose,
  onSuccess,
  API_BACK,
  accessToken,
  canEdit = false,
}) {
  const [category, setCategory] = useState(null);
  const [originalData, setOriginalData] = useState({}); // Thêm state để lưu dữ liệu gốc
  const [formData, setFormData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (show && id) {
      const fetchCategoryDetail = async () => {
        setLoading(true);
        setIsEditing(false);
        try {
          const res = await axios.get(`${API_BACK}/project-categories/${id}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.data.success) {
            const fetchedData = res.data.data;
            setCategory(fetchedData);
            setFormData(fetchedData);
            setOriginalData(fetchedData); // Lưu trữ dữ liệu gốc khi fetch thành công
          } else {
            toast.error("Không thể tải chi tiết.");
            onClose();
          }
        } catch (error) {
          toast.error("Lỗi khi tải chi tiết.");
          onClose();
        } finally {
          setLoading(false);
        }
      };
      fetchCategoryDetail();
    }
  }, [show, id, API_BACK, accessToken, onClose]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseInt(value, 10) : value,
    }));
  };

  const handleSave = async () => {
    if (!formData.projectName) {
      toast.error("Tên danh mục không được để trống.");
      return;
    }

    // Kiểm tra xem dữ liệu có thay đổi không
    if (areObjectsEqual(formData, originalData)) {
      toast.info("Không có thay đổi nào để lưu.");
      setIsEditing(false); // Tắt chế độ chỉnh sửa nếu không có gì thay đổi
      return;
    }

    const confirm = window.confirm(
      "Bạn có chắc chắn muốn cập nhật danh mục này không?"
    );
    if (!confirm) {
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.put(
        `${API_BACK}/project-categories/${id}`,
        {
          projectName: formData.projectName,
          projectType: formData.projectType || "",
          constructionLevel: formData.constructionLevel || 0,
          description: formData.description || "",
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          params: { categoryId: id },
        }
      );

      toast.success("Cập nhật thành công!");
      onSuccess();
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
          <h2 style={{ flex: 1 }}>
            {isEditing ? "Chỉnh sửa danh mục dự án" : "Chi tiết danh mục dự án"}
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
          category && (
            <div className="modal-body">
              <div className="form-group">
                <label>Tên danh mục dự án (*)</label>
                <textarea
                  name="projectName"
                  value={
                    isEditing ? formData.projectName : category.projectName
                  }
                  onChange={handleChange}
                  style={{
                    overflow: "auto",
                    resize: "auto",
                  }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Loại dự án</label>
                <input
                  name="projectType"
                  value={
                    isEditing ? formData.projectType : category.projectType
                  }
                  onChange={handleChange}
                  type="text"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Cấp độ xây dựng</label>
                <input
                  name="constructionLevel"
                  value={
                    isEditing
                      ? formData.constructionLevel
                      : category.constructionLevel
                  }
                  onChange={handleChange}
                  type="number"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  name="description"
                  value={
                    isEditing ? formData.description : category.description
                  }
                  onChange={handleChange}
                  rows="3"
                  readOnly={!isEditing}
                ></textarea>
              </div>

              {!isEditing && (
                <>
                  <hr />
                  <div className="form-group-viewonly">
                    <label>Tạo bởi:&nbsp;</label>
                    <span>
                      {category.createdBy} lúc{" "}
                      {formatDateTimeForDisplay(category.createdAt)}
                    </span>
                  </div>
                  <div className="form-group-viewonly">
                    <label>Cập nhật lần cuối bởi:&nbsp;</label>
                    <span>
                      {category.updatedBy} lúc{" "}
                      {formatDateTimeForDisplay(category.updatedAt)}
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
          {isEditing ? (
            <>
              <button
                className="btn btn-danger"
                onClick={() => {
                  setIsEditing(false);
                  setFormData(originalData); // Khôi phục dữ liệu ban đầu
                }}
              >
                <FontAwesomeIcon icon={faTimes} /> Hủy
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={isSubmitting}
              >
                <FontAwesomeIcon icon={faSave} />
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
