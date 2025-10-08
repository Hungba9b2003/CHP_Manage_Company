// src/components/ConfirmModal.js

import React from "react";
import "./../../Styles/Confirm.css"; // Import file CSS

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, children }) => {
  // Nếu modal không được mở, không render gì cả
  if (!isOpen) {
    return null;
  }

  // Ngăn việc click vào modal làm đóng modal (chỉ đóng khi click vào overlay)
  const handleModalContentClick = (e) => {
    e.stopPropagation();
  };

  return (
    // Lớp phủ, khi click vào sẽ gọi hàm onClose
    <div className="confirm-overlay" onClick={onClose}>
      <div className="confirm-modal" onClick={handleModalContentClick}>
        <div className="confirm-header">
          <h2 className="confirm-title">{title}</h2>
          {/* Nút đóng gọi hàm onClose */}
          <button onClick={onClose} className="close-btn">
            &times;
          </button>
        </div>

        <div className="confirm-body">
          {/* 'children' cho phép bạn truyền bất kỳ nội dung nào vào đây */}
          {children}
        </div>

        <div className="confirm-footer">
          {/* Nút Hủy gọi hàm onClose */}
          <button onClick={onClose} className="btn btn-danger">
            Hủy
          </button>
          {/* Nút Xác nhận gọi hàm onConfirm */}
          <button onClick={onConfirm} className="btn btn-primary">
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
