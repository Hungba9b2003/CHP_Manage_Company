// src/Components/Request/PayloadDetails/PayloadTaskDetail.jsx
import React from "react";
import { memo } from "react";

// Định nghĩa các enum trạng thái
const statusMap = {
  0: "Đã giao",
  1: "Đang tiến hành",
  2: "Đã hoàn thành",
  3: "Đang trì hoãn",
  4: "Chậm tiến độ",
};

const PayloadTaskDetail = memo(({ initialPayload }) => {
  let parsedPayload = {};
  try {
    if (typeof initialPayload === 'string') {
      parsedPayload = JSON.parse(initialPayload);
    } else if (typeof initialPayload === 'object') {
      parsedPayload = initialPayload;
    }
  } catch (e) {
    console.warn("Payload is not valid JSON string or object.");
  }

  const taskId = parsedPayload.taskId || "Không xác định";
  const finalStatus = parsedPayload.finalStatus !== undefined
    ? statusMap[parsedPayload.finalStatus] || "Không xác định"
    : "Không xác định";

  return (
    <div className="modal-payload-box-wrapper">
      <h4 className="payload-box-title">Chi tiết yêu cầu</h4>
      <div className="payload-fields-container">
        <div className="form-group">
          <label className="form-label">Task ID:</label>
          <p className="form-static">{taskId}</p>
        </div>
        <div className="form-group">
          <label className="form-label">Trạng thái:</label>
          <p className="form-static">{finalStatus}</p>
        </div>
      </div>
    </div>
  );
});

export default PayloadTaskDetail;