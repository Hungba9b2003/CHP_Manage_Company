import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faEdit } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify"; // Import toast
import { createPortal } from "react-dom";
export default function SkillDetail({
  onClose,
  onSave,
  id,
  show,
  API_BACK,
  accessToken,
}) {
  const [skillDetail, setSkillDetail] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedSkill, setEditedSkill] = useState(null);

  const fetchSkillDetail = async () => {
    try {
      const response = await fetch(`${API_BACK}/skills/${id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      // Assuming response.json() is needed to parse the JSON body
      const data = await response.json();
      if (data.success) {
        setSkillDetail(data.data);
        setEditedSkill(data.data); // Initialize editedSkill with fetched data
      } else {
        toast.error(data.message || "Không thể lấy chi tiết kỹ năng.");
        onClose();
      }
    } catch (error) {
      console.error("Error fetching skill detail:", error);
      const errorMessage =
        error?.response?.data?.message ||
        "Lỗi kết nối khi lấy chi tiết kỹ năng.";
      toast.error(errorMessage);
      onClose();
    }
  };

  useEffect(() => {
    if (show && id) {
      // Only fetch if the modal is shown and an ID is provided
      fetchSkillDetail();
    } else if (!show) {
      // Reset state when the modal is closed
      setSkillDetail(null);
      setEditedSkill(null);
      setIsEditing(false);
    }
  }, [show, id, accessToken, API_BACK]); // Add dependencies

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditedSkill((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (!editedSkill || !editedSkill.name || !editedSkill.description) {
      toast.error("Vui lòng điền đầy đủ thông tin trước khi lưu.");
      return;
    }

    const hasChanged =
      editedSkill.name !== skillDetail.name ||
      editedSkill.description !== skillDetail.description;

    if (!hasChanged) {
      toast.info("Không có thay đổi nào để lưu.");
      return;
    }
    const confirm = window.confirm("Bạn có chắc chắn muốn lưu thay đổi không?");
    if (!confirm) return;
    try {
      const response = await axios.put(
        `${API_BACK}/skills/${id}`,
        {
          name: editedSkill.name,
          description: editedSkill.description,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (response.data.success) {
        toast.success("Lưu thay đổi thành công!");
        setIsEditing(false);
        onSave();
      } else {
        toast.error(response.data.message || "Lưu thay đổi thất bại.");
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
    }
  };

  const handleCancelEdit = () => {
    setEditedSkill(skillDetail); // Revert to the original skill detail
    setIsEditing(false);
  };

  if (!show) return null;

  if (!skillDetail) {
    return createPortal(
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "500px", width: "90%" }}
        >
          <div className="modal-header">
            <h2>Chi tiết kĩ năng</h2>
          </div>
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Đang tải...</p>
          </div>
          <button
            className="modal-close-btn"
            onClick={() => onClose()}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
      </div>,
      document.getElementById("modal-root")
    );
  }

  return createPortal(
    <div>
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "500px", width: "90%" }}
        >
          <h2>Chi tiết kĩ năng</h2>
          <button
            className="modal-close-btn"
            onClick={() => onClose()}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <div className="SkillList-wrapper">
            {isEditing ? (
              <>
                <div className="form-group">
                  <label htmlFor="skill-name">Tên kỹ năng</label>
                  <textarea
                    id="skill-name"
                    name="name"
                    value={editedSkill.name}
                    rows={1}
                    onChange={(e) => {
                      // Cập nhật state
                      setEditedSkill((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }));
                    }}
                    style={{
                      overflow: "auto",
                      resize: "none",
                    }}
                    onInput={(e) => {
                      e.target.style.height = "auto";
                      e.target.style.height = e.target.scrollHeight + "px";
                    }}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="skill-description">Mô tả</label>
                  <textarea
                    id="skill-description"
                    name="description"
                    value={editedSkill.description}
                    rows={3}
                    onChange={(e) => {
                      // Cập nhật state
                      setEditedSkill((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }));

                      // Tự động resize
                      e.target.style.height = "auto";
                      e.target.style.height = `${e.target.scrollHeight}px`;
                    }}
                  />
                </div>
                <div className="skill-actions">
                  <button className="btn btn-danger" onClick={handleCancelEdit}>
                    <FontAwesomeIcon icon={faTimes} />
                    Hủy
                  </button>
                  <button className="btn btn-primary" onClick={handleSave}>
                    <FontAwesomeIcon icon={faSave} />
                    Lưu
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="skill-detail-group">
                  <label>Tên kỹ năng:</label>
                  <p className="skill-static-text">{skillDetail.name}</p>
                </div>
                <div className="skill-detail-group">
                  <label>Mô tả:</label>
                  <p className="skill-static-text">{skillDetail.description}</p>
                </div>
                <div className="skill-detail-group">
                  <label>Tạo bởi:</label>
                  <p className="skill-static-text">{skillDetail.createdBy}</p>
                </div>
                <div className="skill-detail-group">
                  <label>Ngày tạo:</label>
                  <p className="skill-static-text">
                    {new Date(
                      ...skillDetail.createdAt.slice(0, 6)
                    ).toLocaleString()}
                  </p>
                </div>
                <div className="skill-detail-group">
                  <label>Cập nhật bởi:</label>
                  <p className="skill-static-text">{skillDetail.updatedBy}</p>
                </div>
                <div className="skill-detail-group">
                  <label>Thời gian cập nhật:</label>
                  <p className="skill-static-text">
                    {new Date(
                      ...skillDetail.updatedAt.slice(0, 6)
                    ).toLocaleString()}
                  </p>
                </div>

                <div className="skill-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => setIsEditing(true)}
                  >
                    <FontAwesomeIcon icon={faEdit} /> Chỉnh sửa
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}
