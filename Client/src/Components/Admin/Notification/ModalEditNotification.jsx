// src/Components/Notification/ModalEditNotification.jsx

import React, { useState, useContext, useEffect } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { createPortal } from "react-dom";

const ModalEditNotification = ({ show, onClose, onUpdated, data }) => {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    url: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // Cập nhật formData khi prop 'data' thay đổi
  useEffect(() => {
    if (data) {
      setFormData({
        title: data.title || "",
        content: data.content || "",
        url: data.url || "",
      });
    }
  }, [data]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Tạo payload chỉ chứa các trường cần cập nhật
    const payload = {
      title: formData.title,
      content: formData.content,
      url: formData.url,
    };

    try {
      const res = await axios.put(
        `${API_BACK}/notifications/${data.id}`,
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.data.success) {
        toast.success("Thông báo đã được cập nhật thành công!");
        onClose();
        onUpdated(); // Gọi hàm này để component cha cập nhật lại danh sách
      } else {
        toast.error(res.data.message || "Không thể cập nhật thông báo.");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Lỗi khi cập nhật thông báo."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!show || !data) return null;

  return createPortal(
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "600px" }}>
        <div className="modal-header-fixed">
          <h3>Chỉnh sửa Thông báo</h3>
          <button onClick={onClose} className="modal-close-btn">
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-main-content">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Tiêu đề *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Nội dung (hỗ trợ HTML đơn giản)</label>
              <textarea
                name="content"
                value={formData.content}
                rows={2}
                style={{
                  overflow: "hidden",
                  height: "auto",
                }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                onChange={handleInputChange}
              ></textarea>
            </div>
            <div className="form-group">
              <label>URL điều hướng</label>
              <input
                type="text"
                name="url"
                value={formData.url}
                onChange={handleInputChange}
              />
            </div>
          </form>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Hủy
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
};

export default ModalEditNotification;
