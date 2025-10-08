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
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(
    2,
    "0"
  )} ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
};

export default function ModalCertificateTagDetail({
  show,
  id,
  onClose,
  onSuccess,
  API_BACK,
  accessToken,
  canEdit = false,
}) {
  const [tag, setTag] = useState(null);
  const [formData, setFormData] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (show && id) {
      const fetchTagDetail = async () => {
        setLoading(true);
        setIsEditing(false);
        try {
          const res = await axios.get(`${API_BACK}/certificate-tags/${id}`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.data.success) {
            setTag(res.data.data);
            setFormData(res.data.data);
          } else {
            toast.error("Không thể tải chi tiết thẻ.");
            onClose();
          }
        } catch (error) {
          toast.error("Lỗi khi tải chi tiết thẻ.");
          onClose();
        } finally {
          setLoading(false);
        }
      };
      fetchTagDetail();
    }
  }, [show, id, API_BACK, accessToken]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Tên thẻ không được để trống.");
      return;
    }
    setIsSubmitting(true);
    try {
      await axios.put(
        `${API_BACK}/certificate-tags/${id}`,
        {
          name: formData.name,
          description: formData.description || "",
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          params: { tagId: id },
        }
      );
      toast.success("Cập nhật thẻ thành công!");
      onSuccess();
      onClose();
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
          <h2 style={{ flex: 1 }}>
            {isEditing ? "Chỉnh sửa thẻ" : "Chi tiết thẻ"}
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
          tag && (
            <div className="modal-body">
              <div className="form-group">
                <label>Tên thẻ (*)</label>
                <textarea
                  name="name"
                  value={isEditing ? formData.name : tag.name}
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
                <label>Mô tả</label>
                <textarea
                  name="description"
                  value={isEditing ? formData.description : tag.description}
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
                  readOnly={!isEditing}
                ></textarea>
              </div>
              {!isEditing && (
                <>
                  <hr />
                  <div className="form-group-viewonly">
                    <label>Tạo bởi:&nbsp;</label>
                    <span>
                      {tag.createdBy} lúc{" "}
                      {formatDateTimeForDisplay(tag.createdAt)}
                    </span>
                  </div>
                  <div className="form-group-viewonly">
                    <label>Cập nhật bởi:&nbsp;</label>
                    <span>
                      {tag.updatedBy} lúc{" "}
                      {formatDateTimeForDisplay(tag.updatedAt)}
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
                onClick={() => setIsEditing(false)}
              >
                <FontAwesomeIcon icon={faTimes} /> Hủy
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
