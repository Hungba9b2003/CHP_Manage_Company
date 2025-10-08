// src/pages/Projects/Projects.js
import React from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import "../../Styles/Admin/Permission.css"; // Có thể đổi tên CSS file để phù hợp hơn
import Navbar from "../../Components/Utils/Navbar"; // Import Navbar component

export default function Projects() {
  const navigate = useNavigate();
  const location = useLocation();

  // Định nghĩa các mục menu cho Navbar
  const menuProjectItems = [
    { label: "Tất cả", path: "/projects/all" },
    { label: "Cá nhân", path: "/projects/my" },
    { label: "Bộ phận", path: "/projects/department" },
    { label: "Công ty", path: "/projects/company" },
  ];

  const handleTabClick = (tabPath) => {
    navigate(tabPath);
  };

  return (
    <>
      {/* Sử dụng Navbar component thay cho các button */}
      <Navbar menuItems={menuProjectItems} handleTabClick={handleTabClick} />

      <Outlet />
    </>
  );
}
