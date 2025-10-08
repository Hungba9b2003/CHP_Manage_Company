import React, { useState } from "react";

// Định nghĩa một hằng số cho độ dài tối đa trước khi cần "Xem thêm"
const MAX_LENGTH = 20;

const NoteCell = ({ note }) => {
  // State để kiểm soát việc modal có đang mở hay không
  const [isModalOpen, setModalOpen] = useState(false);

  // Nếu không có ghi chú, hiển thị thông báo
  if (!note) {
    return (
      <div className="task-col col-note">
        <span style={{ color: "#999", fontStyle: "italic" }}>Không có</span>
      </div>
    );
  }

  // Xác định xem ghi chú có cần được cắt ngắn không
  const isTruncated = note.length > MAX_LENGTH;

  const openModal = () => setModalOpen(true);
  const closeModal = () => setModalOpen(false);

  return (
    <>
      {/* Phần hiển thị trong bảng */}
      <div className="task-col col-note" title={note}>
        <div
          className="note-content-wrapper"
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <p className="note-text">
            {isTruncated ? `${note.substring(0, MAX_LENGTH)}...` : note}
          </p>
          {/* Chỉ hiển thị nút "Xem thêm" nếu văn bản thực sự dài */}
          {isTruncated && (
            <button onClick={openModal} className="read-more-btn">
              Xem thêm
            </button>
          )}
        </div>
      </div>

      {/* --- PHẦN MODAL --- */}
      {/* Chỉ render modal khi isModalOpen là true */}
      {isModalOpen && (
        // Lớp nền mờ
        <div className="note-modal-backdrop" onClick={closeModal}>
          {/* Nội dung modal, ngăn sự kiện click lan ra lớp nền */}
          <div
            className="note-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="note-modal-header">
              <h3>Chi tiết Ghi chú</h3>
              <button onClick={closeModal} className="close-btn">
                &times; {/* Dấu 'x' để đóng */}
              </button>
            </div>
            <div className="note-modal-body">
              {/* Dùng 'pre-wrap' để giữ lại các khoảng trắng và xuống dòng */}
              <p style={{ whiteSpace: "pre-wrap" }}>{note}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default NoteCell;
