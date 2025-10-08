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

// Hàm helper để định dạng ngày tháng
const formatDateForInput = (dateArray) => {
  if (!dateArray || dateArray.length < 3) return "";
  const [year, month, day] = dateArray;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
};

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

export default function ModalCategoryCompanyDetail({
  show,
  id,
  onClose,
  onSuccess,
  API_BACK,
  accessToken,
  canEdit = false,
}) {
  const [category, setCategory] = useState(null);
  const [originalData, setOriginalData] = useState({});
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
          const res = await axios.get(`${API_BACK}/company-categories/${id}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.data.success) {
            const fetchedData = res.data.data;
            setCategory(fetchedData);
            const initialFormData = {
              companyName: fetchedData.companyName,
              contactPerson: fetchedData.contactPerson,
              startDate: formatDateForInput(fetchedData.startDate),
              contactEmail: fetchedData.contactEmail,
              contactPhone: fetchedData.contactPhone,
              endDate: formatDateForInput(fetchedData.endDate),
            };
            setFormData(initialFormData);
            setOriginalData(initialFormData); // Lưu trữ dữ liệu ban đầu
          } else {
            toast.error("Không thể tải chi tiết danh mục.");
            onClose();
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
          onClose();
        } finally {
          setLoading(false);
        }
      };
      fetchCategoryDetail();
    }
  }, [show, id, API_BACK, accessToken, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    // Bước 1: Kiểm tra tên danh mục không được trống
    if (!formData.companyName) {
      toast.error("Tên danh mục không được để trống.");
      return;
    }

    // Bước 2: So sánh formData với originalData
    if (areObjectsEqual(formData, originalData)) {
      toast.info("Không có thay đổi nào để lưu.");
      setIsEditing(false); // Có thể tắt chế độ chỉnh sửa
      return;
    }

    // Bước 3: Xác nhận từ người dùng
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn lưu thay đổi này không?"
    );
    if (!confirm) {
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.put(`${API_BACK}/company-categories/${id}`, formData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });
      toast.success("Cập nhật thành công!");
      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi khi cập nhật.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!show) return null;

  // Tạo Portal cho loading và modal chính
  const renderContent = () => {
    if (loading) {
      return (
        <div
          className="modal-content"
          style={{ width: "90%", maxWidth: "500px" }}
        >
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <div
            className="spinner-container"
            style={{ padding: "50px", textAlign: "center" }}
          >
            <div className="spinner"></div>
            <p>Đang tải thông tin...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="modal-content fixed-layout" style={{ maxWidth: "800px" }}>
        <div className="modal-header">
          <h2 style={{ flex: 1 }}>
            {isEditing
              ? "Chỉnh sửa danh mục công ty"
              : "Chi tiết danh mục công ty"}
          </h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {category && (
          <div className="modal-body" style={{ display: "flex", gap: "20px" }}>
            {/* Cột trái */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "15px",
              }}
            >
              <div className="form-group">
                <label>Tên danh mục công ty (*)</label>
                <input
                  name="companyName"
                  value={
                    isEditing ? formData.companyName : category.companyName
                  }
                  onChange={handleChange}
                  type="text"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Người liên hệ</label>
                <input
                  name="contactPerson"
                  value={
                    isEditing ? formData.contactPerson : category.contactPerson
                  }
                  onChange={handleChange}
                  type="text"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Ngày thành lập</label>
                <input
                  type="date"
                  name="startDate"
                  value={
                    isEditing
                      ? formData.startDate
                      : formatDateForInput(category.startDate)
                  }
                  onChange={handleChange}
                  readOnly={!isEditing}
                />
              </div>
            </div>

            {/* Cột phải */}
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
                  value={
                    isEditing
                      ? formData.contactEmail || ""
                      : category.contactEmail || ""
                  }
                  onChange={handleChange}
                  type="email"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input
                  name="contactPhone"
                  value={
                    isEditing
                      ? formData.contactPhone || ""
                      : category.contactPhone || ""
                  }
                  onChange={handleChange}
                  type="tel"
                  readOnly={!isEditing}
                />
              </div>
              <div className="form-group">
                <label>Ngày giải thể</label>
                <input
                  type="date"
                  name="endDate"
                  value={
                    isEditing
                      ? formData.endDate || ""
                      : formatDateForInput(category.endDate) || ""
                  }
                  onChange={handleChange}
                  readOnly={!isEditing}
                />
              </div>
            </div>
          </div>
        )}

        <div
          className="modal-department-buttons"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "20px",
          }}
        >
          <div style={{ justifyContent: "flex-start" }}>
            {!isEditing && category && (
              <>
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
          {!isEditing && canEdit && (
            <button
              className="btn btn-primary"
              style={{ height: "40px" }}
              onClick={() => setIsEditing(true)}
            >
              <FontAwesomeIcon icon={faPenToSquare} /> Chỉnh Sửa
            </button>
          )}
          {isEditing && (
            <div>
              <button
                className="btn btn-danger"
                onClick={() => {
                  setIsEditing(false);
                  setFormData(originalData); // Quay lại dữ liệu ban đầu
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
            </div>
          )}
        </div>
      </div>
    );
  };

  return createPortal(
    <div className="modal-overlay" style={{ zIndex: 1000 }}>
      {renderContent()}
    </div>,
    document.getElementById("modal-root")
  );
}
