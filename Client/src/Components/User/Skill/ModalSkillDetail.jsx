import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBan,
  faSave,
  faEdit,
  faPaperPlane,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";

export default function ModalSkillDetail({
  onClose,
  show,
  id,
  API_BACK,
  accessToken,
  uid,
  onSave,
  userInfor,
  currentPermission,
}) {
  const [skillDetail, setSkillDetail] = useState(null);
  const [editedSkill, setEditedSkill] = useState({
    description: "",
    isVerified: false,
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const fetchSkillDetail = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/users/${uid}/skills/${id}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const data = response.data.data;
      setSkillDetail(data);
      setEditedSkill({
        description: data.description || "",
        isVerified: data.isVerified || false,
      });
    } catch (error) {
      console.error("Error fetching skill detail:", error);
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    }
  };
  const handleApprove = async (status) => {
    let reason = "Thông tin hợp lệ, đã được xác minh."; // Lý do mặc định cho việc phê duyệt

    // Nếu hành động là TỪ CHỐI, yêu cầu nhập lý do
    if (status === "REJECTED") {
      const userReason = window.prompt("Vui lòng nhập lý do từ chối:", "");

      // Nếu người dùng nhấn "Cancel"
      if (userReason === null) {
        return; // Dừng hàm
      }
      // Nếu người dùng không nhập gì và nhấn "OK"
      if (userReason.trim() === "") {
        toast.warn("Lý do từ chối không được để trống.");
        return; // Dừng hàm
      }
      reason = userReason.trim(); // Lấy lý do người dùng đã nhập
    } else {
      // Đối với hành động PHÊ DUYỆT, chỉ cần xác nhận
      const confirmApprove = window.confirm(
        "Bạn có chắc muốn xác minh thông tin người dùng này?"
      );
      if (!confirmApprove) return;
    }

    setIsLoading(true);
    try {
      await axios.post(
        `${API_BACK}/api/approvals/process-verification`,
        {
          isApproved: status === "APPROVED",
          requestType: "VERIFY_USER_SKILL",
          entityId: id,
          requesterId: Number(uid),
          reason: reason,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const successMessage =
        status === "APPROVED" ? "Xác minh thành công!" : "Từ chối thành công!";
      toast.success(successMessage);
      onSave();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (show && id) {
      fetchSkillDetail();
    } else if (!show) {
      setSkillDetail(null);
      setEditedSkill({ description: "", isVerified: false });
      setIsEditing(false);
    }
  }, [show, id]);

  const formatDate = (arr) => {
    if (!arr) return "Không có";
    const date = new Date(...arr.slice(0, 6));
    return date.toLocaleDateString("vi-VN");
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditedSkill((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCancelEdit = () => {
    setEditedSkill({
      description: skillDetail.description || "",
      isVerified: skillDetail.isVerified || false,
    });
    setIsEditing(false);
  };

  const handleSave = async () => {
    const confirm = window.confirm("Bạn có chắc muốn lưu các thay đổi?");
    if (!confirm) return;

    try {
      await axios.put(`${API_BACK}/users/${uid}/skills/${id}`, editedSkill, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      });
      setIsEditing(false);
      fetchSkillDetail();
      onSave();
      toast.success("Cập nhật kỹ năng thành công!");
    } catch (err) {
      console.error("Lỗi khi cập nhật kỹ năng:", err);
      toast.error(
        "Dữ liệu không hợp lệ hoặc " + err.response?.data?.message ||
          "Lỗi hệ thống"
      );
    }
  };

  if (!show) return null;
  if (!skillDetail) {
    return (
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "500px", width: "90%" }}
        >
          <div
            className="spinner-container"
            style={{ padding: "50px", textAlign: "center" }}
          >
            <button
              className="modal-close-btn"
              onClick={() => {
                handleCancelEdit();
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <div className="spinner"></div>
            <p>Đang tải thông tin...</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="modal-overlay">
      <div
        className="modal-content fixed-layout"
        style={{ maxWidth: "750px", width: "95%" }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ flex: 1 }}>
            <h2>Chi tiết kỹ năng: {skillDetail.skillName}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body" style={{ display: "flex", gap: "20px" }}>
          {/* Cột trái */}
          <div style={{ flex: 1 }}>
            <div className="form-group">
              <label>Tên kỹ năng:</label>
              <input type="text" value={skillDetail.skillName} disabled />
            </div>

            <div className="form-group">
              <label>Mô tả:</label>
              <textarea
                name="description"
                value={editedSkill.description}
                onChange={handleChange}
                rows={3}
                style={{ resizeY: "auto" }}
                disabled={!isEditing}
              />
            </div>
          </div>

          {/* Cột phải */}
          <div style={{ flex: 1 }}>
            <div className="form-group">
              <label>Người tạo:</label>
              <input
                type="text"
                value={skillDetail.createdBy || "Không có"}
                disabled
              />
            </div>

            <div className="form-group">
              <label>Ngày tạo:</label>
              <input
                type="text"
                value={formatDate(skillDetail.createdAt)}
                disabled
              />
            </div>

            <div className="form-group">
              <label>Người cập nhật:</label>
              <input
                type="text"
                value={skillDetail.updatedBy || "Không có"}
                disabled
              />
            </div>

            <div className="form-group">
              <label>Ngày cập nhật:</label>
              <input
                type="text"
                value={formatDate(skillDetail.updatedAt)}
                disabled
              />
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="actions sticky-actions">
          {isEditing ? (
            <>
              <button className="btn btn-danger" onClick={handleCancelEdit}>
                <FontAwesomeIcon icon={faTimes} /> Hủy
              </button>

              {/* Logic for Save vs. Send Request */}
              {currentPermission?.SKILL?.canUpdate ||
              uid === userInfor?.userId ? (
                <button className="btn btn-primary" onClick={handleSave}>
                  <FontAwesomeIcon icon={faSave} /> Lưu
                </button>
              ) : (
                currentPermission?.SKILL?.canSendRequest && (
                  <button className="btn btn-secondary" onClick={handleSave}>
                    <FontAwesomeIcon icon={faPaperPlane} /> Gửi yêu cầu
                  </button>
                )
              )}
            </>
          ) : (
            <>
              {/* Approval Buttons */}
              {currentPermission?.SKILL?.canApprove &&
                skillDetail.verificationStatus === "PENDING" && (
                  <>
                    <button
                      className="btn btn-success"
                      onClick={() => handleApprove("APPROVED")}
                    >
                      <FontAwesomeIcon icon={faCheck} /> Xác minh
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleApprove("REJECTED")}
                    >
                      <FontAwesomeIcon icon={faTimes} /> Từ chối
                    </button>
                  </>
                )}

              {/* Edit Button */}
              {(currentPermission?.SKILL?.canUpdate ||
                currentPermission?.SKILL?.canSendRequest ||
                uid === userInfor?.userId) && (
                <button
                  className="btn btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  <FontAwesomeIcon icon={faEdit} /> Chỉnh sửa
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
