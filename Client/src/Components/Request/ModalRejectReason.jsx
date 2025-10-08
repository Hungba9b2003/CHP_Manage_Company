import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import "../../Styles/Request/Request.css";
import { toast } from "react-toastify";

const ModalRejectReason = ({ show, onClose, onSubmit }) => {
  const [reason, setReason] = useState("");

  if (!show) return null;

  const handleSubmit = () => {
    if (reason.trim() === "") {
      toast.error("Vui lòng nhập lý do từ chối.");
      return;
    }
    onSubmit(reason);
    setReason("");
  };

  const handleClose = () => {
    setReason("");
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        style={{ maxWidth: "500px", width: "90%" }}
      >
        <div className="modal-header">
          <h2
            style={{
              margin: 0,
              fontSize: "24px",
              textAlign: "center",
              flexGrow: 1,
            }}
          >
            Lý do từ chối yêu cầu
          </h2>
          <button className="modal-close-btn" onClick={handleClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label" htmlFor="rejectReason">
              Vui lòng nhập lý do từ chối:
            </label>
            <textarea
              id="rejectReason"
              className="form-control"
              rows="5"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ví dụ: Đề xuất chưa đầy đủ thông tin hoặc không phù hợp với quy định..."
              style={{ resize: "vertical" }}
            />
          </div>
        </div>
        <div className="actions">
          <button className="btn btn-danger" onClick={handleClose}>
            Hủy
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            Gửi lý do & Từ chối
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModalRejectReason;
