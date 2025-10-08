import React, { useState, useEffect, useContext } from "react";

import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
// Hàm tiện ích để định dạng thời gian (có thể dùng lại từ component list)
const formatDateTime = (dateTimeArray) => {
  if (!dateTimeArray || dateTimeArray.length < 6) return "N/A";
  const [year, month, day, hour, minute, second] = dateTimeArray;
  const date = new Date(year, month - 1, day, hour, minute, second);
  return date.toLocaleString();
};

const NotificationTemplateDetail = ({
  templateId,
  onClose,
  onUpdateSuccess,
}) => {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  useEffect(() => {
    const getTemplateDetail = async () => {
      if (!templateId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(
          `${API_BACK}/admin/notification-templates/${templateId}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
        if (response.data.success) {
          setTemplate(response.data.data);
          // Khởi tạo formData với dữ liệu hiện có để chỉnh sửa
          setFormData({
            channel: response.data.data.channel,
            titleTemplate: response.data.data.titleTemplate,
            contentTemplate: response.data.data.contentTemplate,
            recipientType: response.data.data.recipientType,
            // recipientCriteria có thể là object, cần xử lý để đưa vào string nếu API mong muốn
            recipientCriteria: JSON.stringify(
              response.data.data.recipientCriteria || {}
            ),
            isActive: response.data.isActive,
          });
        } else {
          setError(
            response.error || `Không thể tải chi tiết mẫu ID: ${templateId}`
          );
        }
      } catch (err) {
        setError(`Đã xảy ra lỗi khi tải chi tiết: ${err.message}`);
        console.error("Fetch detail error:", err);
      } finally {
        setLoading(false);
      }
    };

    getTemplateDetail();
  }, [templateId]); // Chạy lại khi templateId thay đổi

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUpdateLoading(true);
    setUpdateError(null);
    setUpdateSuccess(false);

    try {
      // Đảm bảo recipientCriteria là một object nếu API yêu cầu
      const payload = {
        ...formData,
        recipientCriteria: JSON.parse(formData.recipientCriteria),
      };

      const response = await axios.put(
        `${API_BACK}/admin/notification-templates/${templateId}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (response.success) {
        setTemplate(response.data); // Cập nhật lại dữ liệu hiển thị sau khi update
        setIsEditing(false); // Thoát khỏi chế độ chỉnh sửa
        setUpdateSuccess(true);
        // Gọi callback nếu có để thông báo cho component cha
        if (onUpdateSuccess) {
          onUpdateSuccess(response.data);
        }
      } else {
        setUpdateError(response.error || "Cập nhật thất bại.");
      }
    } catch (err) {
      setUpdateError(`Đã xảy ra lỗi khi cập nhật: ${err.message}`);
      console.error("Update error:", err);
    } finally {
      setUpdateLoading(false);
    }
  };

  if (!templateId) {
    return null; // Không hiển thị nếu không có templateId
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Chi tiết và Cập nhật Mẫu Thông báo</h2>
          <button className="close-button" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="spinner-container">
              <div className="spinner"></div>
              <p>Đang tải chi tiết...</p>
            </div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : (
            <form onSubmit={handleSubmit} className="template-form">
              <div className="form-group">
                <label>ID:</label>
                <span>{template.id}</span>
              </div>
              <div className="form-group">
                <label htmlFor="eventType">Loại sự kiện:</label>
                {isEditing ? (
                  // eventType có thể không cho chỉnh sửa, chỉ hiển thị
                  <input
                    type="text"
                    id="eventType"
                    name="eventType"
                    value={template.eventType}
                    disabled // Không cho phép chỉnh sửa eventType
                  />
                ) : (
                  <span>{template.eventType}</span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="channel">Kênh:</label>
                {isEditing ? (
                  <input
                    type="text"
                    id="channel"
                    name="channel"
                    value={formData.channel || ""}
                    onChange={handleInputChange}
                    required
                  />
                ) : (
                  <span>{template.channel}</span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="titleTemplate">Tiêu đề mẫu:</label>
                {isEditing ? (
                  <input
                    type="text"
                    id="titleTemplate"
                    name="titleTemplate"
                    value={formData.titleTemplate || ""}
                    onChange={handleInputChange}
                    required
                  />
                ) : (
                  <span>{template.titleTemplate}</span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="contentTemplate">Nội dung mẫu:</label>
                {isEditing ? (
                  <textarea
                    id="contentTemplate"
                    name="contentTemplate"
                    value={formData.contentTemplate || ""}
                    onChange={handleInputChange}
                    style={{
                      overflow: "auto",
                      resize: "none",
                    }}
                    placeholder="Nhập mô tả vai trò"
                    onInput={(e) => {
                      e.target.style.height = "auto";
                      e.target.style.height = e.target.scrollHeight + "px";
                    }}
                    rows={2}
                    required
                  ></textarea>
                ) : (
                  <pre className="content-display">
                    {template.contentTemplate}
                  </pre>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="recipientType">Loại người nhận:</label>
                {isEditing ? (
                  <input
                    type="text"
                    id="recipientType"
                    name="recipientType"
                    value={formData.recipientType || ""}
                    onChange={handleInputChange}
                    required
                  />
                ) : (
                  <span>{template.recipientType}</span>
                )}
              </div>
              <div className="form-group">
                <label htmlFor="recipientCriteria">Tiêu chí người nhận:</label>
                {isEditing ? (
                  <textarea
                    id="recipientCriteria"
                    name="recipientCriteria"
                    value={formData.recipientCriteria || ""}
                    onChange={handleInputChange}
                    rows="3"
                  ></textarea>
                ) : (
                  <pre className="content-display">
                    {JSON.stringify(template.recipientCriteria, null, 2)}
                  </pre>
                )}
              </div>
              <div className="form-group checkbox-group">
                <label htmlFor="isActive">Hoạt động:</label>
                {isEditing ? (
                  <input
                    type="checkbox"
                    id="isActive"
                    name="isActive"
                    checked={formData.isActive || false}
                    onChange={handleInputChange}
                  />
                ) : (
                  <span>{template.isActive ? "Có" : "Không"}</span>
                )}
              </div>
              <div className="form-group">
                <label>Thời gian tạo:</label>
                <span>{formatDateTime(template.createdAt)}</span>
              </div>
              <div className="form-group">
                <label>Thời gian cập nhật:</label>
                <span>{formatDateTime(template.updatedAt)}</span>
              </div>

              <div className="form-actions">
                {isEditing ? (
                  <>
                    <button
                      type="submit"
                      className="btn btn-save"
                      disabled={updateLoading}
                    >
                      {updateLoading ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-cancel"
                      onClick={() => setIsEditing(false)}
                      disabled={updateLoading}
                    >
                      Hủy
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-edit"
                    onClick={() => setIsEditing(true)}
                  >
                    Chỉnh sửa
                  </button>
                )}
                {updateError && (
                  <p className="error-message update-error">{updateError}</p>
                )}
                {updateSuccess && (
                  <p className="success-message">Cập nhật thành công!</p>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationTemplateDetail;
