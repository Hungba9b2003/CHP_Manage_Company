import React, { useState, useEffect } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify"; // Import toast
import { createPortal } from "react-dom";
const ModalAddSkill = ({ show, onClose, onSave, API_BACK, accessToken }) => {
  const [newSkill, setNewSkill] = useState({
    name: "",
    description: "",
  });
  useEffect(() => {
    setNewSkill({ name: "", description: "" });
  }, [show]);

  if (!show) return null;

  return createPortal(
    <>
      <div className="modal-overlay" style={{ zIndex: "1100" }}>
        <div
          className="modal-content"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: "500px", width: "90%", zIndex: "1100" }}
        >
          <button
            className="modal-close-btn"
            onClick={() => onClose()}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <h3>Tạo kĩ năng mới</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const confirm = window.confirm(
                  "Bạn có chắc chắn muốn tạo kĩ năng này không?"
                );
                if (!confirm) {
                  return;
                }

                const res = await axios.post(`${API_BACK}/skills`, newSkill, {
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                  },
                });
                if (res.data.success) {
                  toast.success("Tạo kĩ năng thành công!");
                  onSave();
                  setNewSkill({ name: "", description: "" });
                } else {
                  toast.error(res.data.message || "Tạo kĩ năng thất bại!");
                }
              } catch (err) {
                console.error("Lỗi khi tạo kĩ năng:", err);
                const apiError = err?.response?.data;
                let errorMessage =
                  apiError?.message || "Có lỗi xảy ra khi tạo kĩ năng.";
                if (apiError?.data && typeof apiError.data === "object") {
                  const detailedError = Object.values(apiError.data).join(", ");
                  if (detailedError) {
                    errorMessage += `: ${detailedError}`;
                  }
                }
                toast.error(errorMessage);
              }
            }}
            className="create-role-form"
          >
            <div className="form-group">
              <label htmlFor="roleName">Tên kĩ năng</label>
              <textarea
                id="roleName"
                type="text"
                style={{
                  overflow: "auto",
                  resize: "auto",
                }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                value={newSkill.name}
                onChange={(e) =>
                  setNewSkill({ ...newSkill, name: e.target.value })
                }
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="roleDesc">Mô tả</label>
              <textarea
                id="roleDesc"
                style={{
                  overflow: "auto",
                  resize: "none",
                }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                rows={3}
                value={newSkill.description}
                onChange={(e) =>
                  setNewSkill({ ...newSkill, description: e.target.value })
                }
                required
              ></textarea>
            </div>
            <button type="submit" className="btn btn-primary">
              Tạo
            </button>
          </form>
        </div>
      </div>
    </>,
    document.getElementById("modal-root")
  );
};

export default ModalAddSkill;
