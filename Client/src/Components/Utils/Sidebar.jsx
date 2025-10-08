import React, { useState, useMemo, act } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faHome,
  faUser,
  faEnvelope,
  faFileAlt,
  faChartBar,
  faUserGroup,
  faBuilding,
  faBriefcase,
  faUserShield,
  faThumbsUp,
  faBell,
  faFolder,
  faArrowLeft,
  faTags,
  faCaretLeft,
} from "@fortawesome/free-solid-svg-icons";
import { useContext } from "react";
import { AppContext } from "../../Context/AppContext";
import { NavLink, useLocation } from "react-router-dom";
import "./../../Styles/Sidebar.css";

const menuItems = [
  { label: "Chính", icon: faHome, path: "/", activePaths: ["/"] },

  {
    label: "Cá nhân",
    icon: faUser,
    path: "/profile/info",
    activePaths: [
      "/profile/info",
      "/profile/contract",
      "/profile/certificate",
      "/profile/skill",
      "/profile/experience/workExperience",
      "/profile/experience/projectExperience",
    ],
  },
  {
    label: "Bộ phận",
    icon: faUserGroup,
    path: "/manage/department",
  },
  {
    label: "Công ty",
    icon: faBuilding,
    path: "/manage/companies",
  },
  {
    label: "Dự án",
    icon: faChartBar,
    path: "/projects",
    activePaths: ["/projects", "/project"],
  },
  {
    label: "Hợp đồng",
    icon: faFileAlt,
    path: "/manage/contracts",
    resourceCodes: ["USER_CONTRACT"],
  },

  {
    label: "Yêu cầu",
    icon: faEnvelope,
    path: "/manage/requests",
    resourceCodes: ["APPROVAL"],
  },
  {
    label: "Nhân sự",
    icon: faUserGroup,
    path: "/manage/employees",
    activePaths: ["/manage/employees", "/manage/user"],
    resourceCodes: ["USER"],
  },
  {
    label: "Quyền hạn",
    icon: faUserShield,
    path: "/manage/permission/role",
    activePaths: ["/manage/permission/role", "/manage/permission/user"],
    resourceCodes: ["PERMISSION"],
  },

  {
    label: "Danh mục",
    icon: faTags,
    path: "/category/company", // Sửa lại path cho đúng
    activePaths: [
      "/category/company",
      "/category/project",
      "/category/tag",
      "/category/certificate-standard",
      "/category/skill",
    ],
    resourceCodes: [
      "COMPANY_CATEGORY",
      "PROJECT_CATEGORY",
      "CERTIFICATE_TAG",
      "CERTIFICATE_STANDARD",
      "SKILL",
    ],
    permissionLogic: "full_for_any",
  },
  {
    label: "Thông báo tổng",
    icon: faBell,
    path: "/manage/notification",
    resourceCodes: ["NOTIFICATION"],
  },
];
const REQUIRED_OPERATIONS = new Set([
  "READ",
  "CREATE",
  "UPDATE",
  "SENT_REQUEST",
  "APPROVE",
]);

// Hàm helper để kiểm tra quyền
const checkPermission = (userRoles, resourceCode) => {
  if (!userRoles || userRoles.length === 0) return false;

  for (const role of userRoles) {
    // Đảm bảo role.resources là một mảng trước khi lặp
    if (Array.isArray(role.resources)) {
      for (const resource of role.resources) {
        if (resource.code === resourceCode) {
          // Đảm bảo resource.permissions là một mảng
          if (Array.isArray(resource.permissions)) {
            for (const permission of resource.permissions) {
              if (REQUIRED_OPERATIONS.has(permission.operation)) {
                return true; // Tìm thấy ít nhất một quyền hợp lệ -> cho phép
              }
            }
          }
        }
      }
    }
  }
  return false; // Không tìm thấy quyền nào hợp lệ
};
export default function Sidebar({ userRoles, isOpenSidebar, toggleSidebar }) {
  const { userInfor } = useContext(AppContext);
  const location = useLocation();

  const isMenuItemActive = (item) => {
    const { pathname } = location;

    // Ưu tiên kiểm tra mảng activePaths
    if (item.activePaths && item.activePaths.length > 0) {
      return item.activePaths.some((activePath) => {
        // Xử lý chính xác cho trang chủ
        if (activePath === "/") {
          return pathname === "/";
        }
        // Kiểm tra xem path hiện tại có bắt đầu bằng activePath không
        return pathname.startsWith(activePath);
      });
    }

    // Logic dự phòng: sử dụng item.path
    if (item.path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(item.path);
  };
  const checkFullPermission = (userRoles, resourceCode) => {
    if (!userRoles || userRoles.length === 0) return false;

    // 1. Thu thập tất cả các operation mà người dùng có cho resource này
    const userOperations = new Set();
    for (const role of userRoles) {
      if (Array.isArray(role.resources)) {
        for (const resource of role.resources) {
          if (
            resource.code === resourceCode &&
            Array.isArray(resource.permissions)
          ) {
            resource.permissions.forEach((p) =>
              userOperations.add(p.operation)
            );
          }
        }
      }
    }

    // 2. Kiểm tra xem tập hợp quyền của người dùng có chứa TẤT CẢ các quyền yêu cầu không
    // Hàm every() sẽ trả về true chỉ khi TẤT CẢ các điều kiện đều đúng
    return Array.from(REQUIRED_OPERATIONS).every((requiredOp) =>
      userOperations.has(requiredOp)
    );
  };
  const filteredMenuItems = useMemo(() => {
    // --- BẮT ĐẦU THAY ĐỔI ---
    // Nếu user không có role, chỉ hiển thị mục "Cá nhân".
    if (!userRoles || userRoles.length === 0) {
      return menuItems.filter((item) => item.label === "Cá nhân");
    }
    // --- KẾT THÚC THAY ĐỔI ---

    // Nếu user có roles, ta thực hiện logic filter đầy đủ như cũ.
    return menuItems.filter((item) => {
      // Những item không có resourceCodes sẽ luôn được hiển thị.
      if (!item.resourceCodes || item.resourceCodes.length === 0) {
        return true;
      }

      // Logic đặc biệt cho "Danh mục"
      if (item.permissionLogic === "full_for_any") {
        return item.resourceCodes.some((code) =>
          checkFullPermission(userRoles, code)
        );
      }

      // Logic mặc định cho các mục menu khác.
      if (item.requireAll) {
        return item.resourceCodes.every((code) =>
          checkPermission(userRoles, code)
        );
      } else {
        return item.resourceCodes.some((code) =>
          checkPermission(userRoles, code)
        );
      }
    });
  }, [userRoles]);

  return (
    <>
      <button className="sidebar-toggle-btn" onClick={toggleSidebar}>
        <FontAwesomeIcon icon={faBars} />
      </button>

      <div className={`sidebar-container ${isOpenSidebar ? "open" : ""}`}>
        <ul className="space_reponsive" style={{ marginBottom: "26px" }}>
          <br />
        </ul>

        <ul className="sidebar-menu">
          {filteredMenuItems.map((item, index) => {
            const isActive = isMenuItemActive(item);
            return (
              <li key={index}>
                <NavLink
                  to={item.path}
                  className={`sidebar-item ${isActive ? "active" : ""}`}
                >
                  <FontAwesomeIcon icon={item.icon} className="sidebar-icon" />
                  <span className="sidebar-label">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
