// src/Components/Notification/NotificationDetail.jsx

import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faArrowRight,
  faPencilAlt,
} from "@fortawesome/free-solid-svg-icons";
import NotificationContent from "./NotificationContent";

// Đối tượng ROUTE_CONFIG giữ nguyên
const ROUTE_CONFIG = {
  VIEW_APPROVAL_DETAIL: {
    path: (params) => `/manage/requests/pending?requestId=${params.requestId}`,
    requiredParams: ["requestId"],
  },
  VIEW_USER_PROFILE: {
    path: (params) => `/manage/user/profile/${params.userId}`,
    requiredParams: ["userId"],
  },
  VIEW_COMPANY_DETAIL: {
    path: (params) => `/manage/companies/${params.companyId}`,
    requiredParams: ["companyId"],
  },
  VIEW_CONTRACT_DETAIL: {
    path: (params) =>
      `/manage/user/contract/${params.userId}?contractId=${params.contractId}`,
    requiredParams: ["userId", "contractId"],
  },
  VIEW_CERTIFICATE_DETAIL: {
    path: (params) =>
      `/manage/user/certificate/${params.userId}?certificateId=${params.certificateId}`,
    requiredParams: ["userId", "certificateId"],
  },
  VIEW_DEPARTMENT_DETAIL: {
    path: (params) => `/manage/department/${params.departmentId}`,
    requiredParams: ["departmentId"],
  },
  VIEW_PROJECT_DETAIL: {
    path: (params) => `/project/overview/${params.projectId}`,
    requiredParams: ["projectId"],
  },
  VIEW_TASK_DETAIL: {
    path: (params) =>
      `/project/tasks/${params.projectId}?taskId=${params.taskId}`,
    requiredParams: ["projectId", "taskId"],
  },
  VIEW_USER_PROFILE: {
    path: (params) => `/manage/user/profile/${params.userId}`,
    requiredParams: ["userId"],
  },
  VIEW_USER_PERMISSIONS: {
    path: (params) => `/manage/permission/user?userId=${params.userId}`,
    requiredParams: ["userId"],
  },
  VIEW_USER_SKILLS: {
    path: (params) => `/manage/user/skills/${params.userId}`,
    requiredParams: ["userId"],
  },
};

// Thêm prop onEdit vào component
const NotificationDetail = ({ data, onClose, isAdmin, onEdit }) => {
  const navigate = useNavigate();

  const { isNavigationPossible, navigationPath } = useMemo(() => {
    if (!data) return { isNavigationPossible: false, navigationPath: null };
    if (data.url)
      return { isNavigationPossible: true, navigationPath: data.url };
    if (data.navigationPayload) {
      const { action, params } = data.navigationPayload;
      const config = ROUTE_CONFIG[action];
      if (config) {
        const hasAllParams = config.requiredParams.every(
          (p) => params && params[p]
        );
        if (hasAllParams) {
          return {
            isNavigationPossible: true,
            navigationPath: config.path(params),
          };
        }
      }
    }
    return { isNavigationPossible: false, navigationPath: null };
  }, [data]);

  if (!data) {
    return null;
  }

  const handleNavigation = () => {
    if (isNavigationPossible && navigationPath) {
      navigate(navigationPath);
      onClose(); // Đóng modal sau khi điều hướng
    }
  };

  const handleEditClick = () => {
    // Gọi hàm onEdit được truyền vào từ component cha
    if (onEdit) {
      onEdit(data); // Truyền dữ liệu thông báo hiện tại để chỉnh sửa
    }
  };

  return createPortal(
    <div
      className="modal-overlay"
      onClick={onClose}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        className="modal-content"
        style={{ maxWidth: "600px", paddingBottom: "0px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{data.title || "Chi tiết thông báo"}</h3>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body">
          <NotificationContent content={data.content} />
        </div>
        <div className="actions">
          <button className="btn btn-danger" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
            Đóng
          </button>

          {/* Thêm nút "Chỉnh sửa" chỉ khi isAdmin là true */}
          {isAdmin && (
            <button
              className="btn btn-warning"
              onClick={handleEditClick}
              title="Chỉnh sửa thông báo này"
              style={{ marginRight: "10px" }}
            >
              <FontAwesomeIcon icon={faPencilAlt} />
              Chỉnh sửa
            </button>
          )}

          {data.navigationPayload.action === "VIEW_APPROVAL_DETAIL" && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                navigate("/manage/requests/pending");
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faArrowRight} />
              Quản lý yêu cầu
            </button>
          )}

          <button
            className="btn btn-primary"
            onClick={() =>
              data.url ? window.open(data.url, "_blank") : handleNavigation()
            }
            disabled={!isNavigationPossible}
            title={
              !isNavigationPossible
                ? "Không đủ thông tin để điều hướng"
                : "Đi đến chi tiết"
            }
          >
            <FontAwesomeIcon icon={faArrowRight} />
            Điều hướng
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
};

export default NotificationDetail;
