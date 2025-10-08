// src/pages/Project/ManageUser.js (hoặc tên file tương ứng)
import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../../Utils/Navbar";
import "../../../Styles/Project/Project.css";
import "../../../Styles/Project/Task.css";

export default function ManageNotification() {
  const menuUserItems = [
  ];

  return (
    <>
      <div style={{ position: "sticky", top: 0 }}>
        <Outlet />
      </div>
    </>
  );
}
