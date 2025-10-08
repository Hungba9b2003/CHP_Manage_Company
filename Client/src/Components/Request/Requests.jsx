import React from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";

export default function Request() {
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveTab = () => {
    if (location.pathname.includes("/manage/requests/pending"))
      return "pending";
    if (location.pathname.includes("/manage/requests/sent")) return "sent";
    if (location.pathname.includes("/manage/requests/processed"))
      return "processed";
    return "pending";
  };

  const activeTab = getActiveTab();

  const handleTabClick = (tabPath) => {
    navigate(`/manage/requests/${tabPath}`);
  };

  return (
    <div className="base-container">
      <nav className="permission-sidebar">
        <button
          className={activeTab === "pending" ? "active" : ""}
          onClick={() => handleTabClick("pending")}
        >
          Đang chờ
        </button>
        <button
          className={activeTab === "sent" ? "active" : ""}
          onClick={() => handleTabClick("sent")}
        >
          Đã gửi
        </button>
        <button
          className={activeTab === "processed" ? "active" : ""}
          onClick={() => handleTabClick("processed")}
        >
          Đã duyệt
        </button>
      </nav>
      <Outlet />
    </div>
  );
}
