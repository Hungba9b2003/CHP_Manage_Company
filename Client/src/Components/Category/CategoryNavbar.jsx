// src/pages/Project/ManageUser.js (hoặc tên file tương ứng)
import React, { useState, useContext, useEffect } from "react";
import { useParams, useNavigate, Outlet } from "react-router-dom";
import axios from "axios";
import Navbar from "../../Components/Utils/Navbar";
import { AppContext } from "../../Context/AppContext";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";


export default function CategoryNavbar() {
  const { currentPermission } = useContext(AppContext);
  const navigate = useNavigate();
  const menuUserItems = [
    
    { label: "Danh mục công ty", path: `/category/company` },
    { label: "Danh mục dự án", path: `/category/project` },
    { label: "Tag chứng chỉ", path: `/category/tag` },
    { label: "Chuẩn chứng chỉ", path: `/category/certificate-standard` },
    { label: "Kĩ năng", path: `/category/skill` },
  ]

  return (
    <>
      <div style={{ position: "sticky", top: 0, zIndex: 998 }}>
        <Navbar menuItems={menuUserItems} />
        <div style={{ margin: "16px" }}></div>
        <Outlet />
      </div>
    </>
  );
}
