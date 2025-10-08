import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";

export default function ModalAddSkill({
  OpenModalSelectedSkill,
  selectedSkills,
  show,
  onClose,
  API_BACK,
  accessToken,
  uid,
  onSave,
}) {
  const [newSkill, setNewSkill] = useState({
    description: "",
    isVerified: false,
  });

  const handleSubmit = async () => {
    // ---- THÊM ĐOẠN KIỂM TRA NÀY ----
    if (selectedSkills.length === 0) {
      toast.error("Vui lòng chọn một kỹ năng trước khi lưu.");
      return; // Dừng hàm tại đây nếu chưa chọn kỹ năng
    }
    // ---- KẾT THÚC ----

    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo kỹ năng mới với thông tin đã nhập không?"
    );
    if (!confirm) return;
    try {

      await axios.post(
        `${API_BACK}/users/${uid}/skills`,
        {
          skillId: selectedSkills[0]?.id || "",
          description: newSkill.description,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      onSave(); // reload skill list
      onClose();
      toast.success("Tạo kỹ năng thành công!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    }
  };
  useEffect(() => {
    setNewSkill({ name: "", description: "" });
  }, [show]);

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        style={{ maxWidth: "600px", width: "90%" }}
      >
        <div className="modal-header">
          <h2>Tạo kỹ năng mới</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label>Tên kỹ năng:</label>
            {selectedSkills.length > 0 ? (
              <ul className="static-text" style={{ listStyleType: "none" }}>
                {selectedSkills.map((skill) => (
                  <li key={skill.id}>
                    <strong>{skill.name}</strong>: {skill.description}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="form-group static-text">Chưa chọn kĩ năng </div>
            )}

            <div className="actions" style={{ justifyContent: "flex-start" }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  OpenModalSelectedSkill();
                }}
              >
                <span>Chọn kĩ năng</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Mô tả:</label>
            <textarea
              value={newSkill.description}
              onChange={(e) =>
                setNewSkill({ ...newSkill, description: e.target.value })
              }
            />
          </div>
        </div>
        <div
          className="actions"
          style={{ textAlign: "right", marginTop: "20px" }}
        >
          <button className="btn btn-primary" onClick={handleSubmit}>
            <FontAwesomeIcon icon={faSave} />Lưu
          </button>
        </div>
      </div>
    </div>
  );
}
