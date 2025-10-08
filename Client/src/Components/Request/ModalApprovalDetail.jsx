// src/Components/Request/ModalApprovalDetail.jsx
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faCheckCircle,
  faTimesCircle,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import "../../Styles/Request/ModalApprovalDetail.css";
import ModalRejectReason from "./ModalRejectReason";
import ModalRequestContentDetail from "./ModalRequestContentDetail";
import { toast } from "react-toastify"; // Import toast
const getRequestTypeText = (type) => {
  switch (type) {
    case "PROJECT":
      return "Dự án";
    case "TASK":
      return "Công việc";
    case "DEPARTMENT":
      return "Bộ phận";
    case "COMPANY":
      return "Công ty";
    case "USER":
      return "Người dùng";
    case "VERIFY_CERTIFICATE":
      return "Xác minh chứng chỉ";
    case "VERIFY_PROJECT_PARTICIPATION":
      return "Xác minh kinh nghiệm dự án";
    case "VERIFY_USER_INFO":
      return "Xác minh thông tin người dùng";
    case "VERIFY_WORK_EXPERIENCE":
      return "Xác minh kinh nghiệm làm việc";
    case "VERIFY_USER_SKILL":
      return "Xác minh kỹ năng người dùng";
    default:
      return type;
  }
};
const ModalApprovalDetail = ({
  id,
  show,
  onClose,
  onSaveSuccess,
  API_BACK,
  accessToken,
  isFromPendingList,
}) => {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRejectReasonModal, setShowRejectReasonModal] = useState(false);
  const [showRequestContentModal, setShowRequestContentModal] = useState(false);

  const formatDateDisplay = (raw) => {
    if (!raw) return "—";
    let yyyy, mm, dd;
    if (Array.isArray(raw) && raw.length >= 3) {
      [yyyy, mm, dd] = raw;
    } else if (typeof raw === "string" && raw.includes("-")) {
      [yyyy, mm, dd] = raw.slice(0, 10).split("-");
    } else {
      return "—";
    }
    return `${String(dd).padStart(2, "0")}/${String(mm).padStart(
      2,
      "0"
    )}/${yyyy}`;
  };

  const getStatusText = (statusCode) => {
    switch (statusCode) {
      case 0:
        return "Chờ duyệt";
      case 1:
        return "Hoàn thành";
      case 2:
        return "Đã từ chối";
      case 3:
        return "Đã hủy";
      default:
        return "Không xác định";
    }
  };

  const fetchDetail = useCallback(async () => {
    if (!id || !accessToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/api/approvals/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        setDetail(res.data.data);
      } else {
        toast.error(res.data.message || "Không thể tải chi tiết yêu cầu.");
        onClose();
      }
    } catch (err) {
      console.error("Lỗi khi tải chi tiết yêu cầu:", err);
      const errorMessage =
        err?.response?.data?.message ||
        "Không thể tải chi tiết yêu cầu. Vui lòng thử lại.";
      toast.error(errorMessage);
      onClose();
    } finally {
      setLoading(false);
    }
  }, [id, API_BACK, accessToken, onClose]);

  useEffect(() => {
    if (show && id) {
      document.body.style.overflow = "hidden";
      fetchDetail();
    } else {
      setDetail(null);
      setLoading(true);
      setShowRequestContentModal(false);
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [show, id, fetchDetail]);

  const handleRequestContentSaveSuccess = () => {
    fetchDetail();
    onSaveSuccess?.();
  };

  const handleViewContentClick = () => {
    setShowRequestContentModal(true);
  };
  const viewableRequestTypes = ["COMPANY", "DEPARTMENT", "PROJECT", "TASK"];
  const handleApprove = async () => {
    if (window.confirm(`Bạn có chắc muốn PHÊ DUYỆT yêu cầu ${detail.id}?`)) {
      try {
        const apiUrl = `${API_BACK}/api/approvals/${detail.id}/approve`;
        await axios.post(
          apiUrl,
          {},
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        toast.success("Yêu cầu đã được phê duyệt thành công!");
        onClose();
        onSaveSuccess?.();
      } catch (error) {
        console.error("Lỗi khi phê duyệt yêu cầu:", error);
        const errorMessage =
          error?.response?.data?.message ||
          "Phê duyệt thất bại. Vui lòng thử lại.";
        toast.error(errorMessage);
      }
    }
  };

  const handleReject = () => {
    setShowRejectReasonModal(true);
  };

  const handleRejectWithReason = async (reason) => {
    if (!id) return;
    try {
      const apiUrl = `${API_BACK}/api/approvals/${id}/reject`;
      await axios.post(
        apiUrl,
        { reason },
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      toast.success("Yêu cầu đã được từ chối thành công!");
      setShowRejectReasonModal(false);
      onClose();
      onSaveSuccess?.();
    } catch (error) {
      console.error("Lỗi khi từ chối yêu cầu:", error);
      const errorMessage =
        error?.response?.data?.message || "Từ chối thất bại. Vui lòng thử lại.";
      toast.error(errorMessage);
    }
  };

  const handleCancel = async () => {
    if (detail.status !== 0) {
      toast.info("Chỉ có thể hủy các yêu cầu đang chờ duyệt.");
      return;
    }
    if (window.confirm(`Bạn có chắc muốn HỦY yêu cầu ${detail.id}?`)) {
      try {
        const apiUrl = `${API_BACK}/api/approvals/${detail.id}/cancel`;
        await axios.post(
          apiUrl,
          {},
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        toast.success("Yêu cầu đã được hủy thành công!");
        onClose();
        onSaveSuccess?.();
      } catch (error) {
        console.error("Lỗi khi hủy yêu cầu:", error);
        const errorMessage =
          error?.response?.data?.message ||
          "Hủy yêu cầu thất bại. Vui lòng thử lại.";
        toast.error(errorMessage);
      }
    }
  };

  const renderField = (label, value) => (
    <div className="form-group">
      <label className="form-label">{label}:</label>
      <p className="form-static">
        {value !== null && value !== undefined && value !== ""
          ? String(value)
          : "—"}
      </p>
    </div>
  );

  const renderStaticTextarea = (label, value) => (
    <div className="form-group">
      <label className="form-label">{label}:</label>
      <p className="form-static" style={{ whiteSpace: "pre-wrap" }}>
        {value !== null && value !== undefined && value !== ""
          ? String(value)
          : "—"}
      </p>
    </div>
  );

  if (!show) return null;

  if (loading) {
    return (
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{
            maxWidth: "500px",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div className="spinner"></div>
          <p>Đang tải chi tiết yêu cầu...</p>
        </div>
      </div>
    );
  }

  if (!detail) {
    return null;
  }

  const modalMaxWidth = "600px";

  return (
    <div className="modal-overlay">
      <div
        className="modal-content modal-detail-layout"
        style={{ maxWidth: modalMaxWidth, width: "95%" }}
      >
        <div className="modal-header">
          <h2 className="modal-title-text">Chi tiết yêu cầu</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body-single-column">
          {renderField("Mã đề xuất", detail.id)}
          {renderField("Loại đề xuất", getRequestTypeText(detail.requestType))}
          {renderField("Trạng thái", getStatusText(detail.status))}
          {renderField("Người đề xuất", detail.requesterUsername)}
          {renderField(
            "Người duyệt cuối cùng",
            detail.processedByUsername || "—"
          )}
          {renderField("Ngày tạo", formatDateDisplay(detail.createdAt))}
          {renderField("Ngày duyệt", formatDateDisplay(detail.processedAt))}
          {renderStaticTextarea("Mô tả yêu cầu", detail.description)}
          {renderStaticTextarea("Ghi chú (Nội bộ)", detail.notes)}
        </div>

        <div className="actions">
          {viewableRequestTypes.includes(detail.requestType) && (
            <button
              className="btn-view-content"
              onClick={handleViewContentClick}
            >
              <FontAwesomeIcon icon={faEye} /> Xem nội dung yêu cầu
            </button>
          )}

          {isFromPendingList ? (
            <>
              <button className="btn-approve-request" onClick={handleApprove}>
                <FontAwesomeIcon icon={faCheckCircle} /> Phê duyệt
              </button>
              <button className="btn-reject-request" onClick={handleReject}>
                <FontAwesomeIcon icon={faTimesCircle} /> Từ chối
              </button>
            </>
          ) : (
            <>
              {detail.status === 0 && (
                <button className="btn-cancel" onClick={handleCancel}>
                  <FontAwesomeIcon icon={faTimesCircle} /> Hủy yêu cầu
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <ModalRejectReason
        show={showRejectReasonModal}
        onClose={() => setShowRejectReasonModal(false)}
        onSubmit={handleRejectWithReason}
      />

      <ModalRequestContentDetail
        id={detail.id}
        show={showRequestContentModal}
        onClose={() => setShowRequestContentModal(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
        initialPayload={detail.payload}
        requestType={detail.requestType}
        isPending={detail.status === 0}
        isFromPendingList={isFromPendingList} // **QUAN TRỌNG: Truyền prop này xuống**
        onSaveSuccess={handleRequestContentSaveSuccess}
      />
    </div>
  );
};

export default ModalApprovalDetail;
