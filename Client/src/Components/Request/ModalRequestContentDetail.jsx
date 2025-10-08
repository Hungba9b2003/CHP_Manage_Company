// src/Components/Request/ModalRequestContentDetail.jsx
import React, { useState, useEffect, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faArrowLeft,
  faSave,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";
import "../../Styles/Request/ModalApprovalDetail.css";

import PayloadCompanyDetail from "./PayloadDetails/PayloadCompanyDetail";
import PayloadDepartmentDetail from "./PayloadDetails/PayloadDepartmentDetail";
import PayloadProjectDetail from "./PayloadDetails/PayloadProjectDetail";
import PayloadTaskDetail from "./PayloadDetails/PayloadTaskDetail";

const ModalRequestContentDetail = ({
  id,
  show,
  onClose,
  API_BACK,
  accessToken,
  initialPayload,
  requestType,
  isPending,
  isFromPendingList,
  onSaveSuccess,
  refreshRequestData, // <-- Thêm prop mới để làm mới dữ liệu
}) => {
  const [editing, setEditing] = useState(false);
  const payloadRef = React.useRef();

  useEffect(() => {
    if (show) {
      setEditing(false);
    }
  }, [show]);

  const handleSaveWrapper = () => {
    if (payloadRef.current && payloadRef.current.handleSave) {
      payloadRef.current.handleSave().then(() => {
        setEditing(false);
        // Sau khi lưu thành công, gọi hàm làm mới dữ liệu thay vì đóng modal
        if (refreshRequestData) {
          refreshRequestData();
        }
        if (onSaveSuccess) {
          onSaveSuccess();
        }
      });
    }
  };

  const handleCancelEditWrapper = () => {
    if (payloadRef.current && payloadRef.current.handleCancelEdit) {
      payloadRef.current.handleCancelEdit().then(() => {
        setEditing(false);
      });
    }
  };

  const renderPayloadComponent = () => {
    if (!initialPayload) {
      return <p className="form-static">Không có dữ liệu chi tiết.</p>;
    }

    const commonProps = {
      id,
      API_BACK,
      accessToken,
      initialPayload,
      isEditing: editing,
      onSaveSuccess,
      ref: payloadRef,
    };

    switch (requestType) {
      case "COMPANY":
        return <PayloadCompanyDetail {...commonProps} />;
      case "DEPARTMENT":
        return <PayloadDepartmentDetail {...commonProps} />;
      case "PROJECT":
        return <PayloadProjectDetail {...commonProps} />;
      case "TASK":
        return <PayloadTaskDetail {...commonProps} />;
      default:
        return (
          <div className="modal-payload-box-wrapper">
            <h4 className="payload-box-title">Dữ liệu chi tiết (Payload)</h4>
            <div className="payload-fields-container">
              <textarea
                className="form-control"
                value={
                  typeof initialPayload === "string"
                    ? initialPayload
                    : JSON.stringify(initialPayload, null, 2)
                }
                readOnly
                rows={8}
                style={{ overflow: "hidden", resize: "vertical" }}
              />
            </div>
          </div>
        );
    }
  };

  if (!show) return null;

  const canEdit = isPending && !isFromPendingList;

  return (
    <div className="modal-overlay">
      <div
        className="modal-content modal-detail-layout"
        style={{ maxWidth: "800px", width: "90%" }}
      >
        <div className="modal-header">
          <h2 className="modal-title-text">Nội dung yêu cầu {id}</h2>
          <button
            className="modal-close-btn"
            onClick={() => {
              if (
                editing &&
                !window.confirm(
                  "Bạn có thay đổi chưa lưu. Bạn có chắc muốn đóng?"
                )
              ) {
                return;
              }
              onClose();
            }}
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body-single-column">
          {renderPayloadComponent()}
        </div>

        <div className="actions modal-content-actions">
          {editing ? (
            <>
              <button
                className="btn btn-danger"
                type="button"
                onClick={handleCancelEditWrapper}
              >
                Hủy
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={handleSaveWrapper}
              >
                Lưu
              </button>
            </>
          ) : (
            canEdit && (
              <button
                className="btn-edit"
                type="button"
                onClick={() => setEditing(true)}
              >
                <FontAwesomeIcon icon={faPenToSquare} /> Chỉnh sửa
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalRequestContentDetail;
