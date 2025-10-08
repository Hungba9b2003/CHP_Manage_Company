import React from "react";
import Navbar from "../Utils/Navbar";
import { useParams, useNavigate } from "react-router-dom";
import { param } from "jquery";
import { Outlet } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
export default function ManageUser() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const handleGoBack = () => {
    navigate("/manage/employees");
  };

  const menuUserItems = [
    {
      icon: <FontAwesomeIcon icon={faArrowLeft} />,
      label: "Quay lại",
      // Thay đổi `path` thành `onClick` để gọi hàm `handleGoBack`
      onClick: handleGoBack,
    },
    ,
    { label: "Thông tin cá nhân", path: `/manage/user/profile/${userId}` },
    { label: "Chứng chỉ", path: `/manage/user/certificate/${userId}` },
    { label: "Kỹ năng", path: `/manage/user/skills/${userId}` },
    { label: "Hợp đồng", path: `/manage/user/contract/${userId}` },
    {
      label: "Kinh nghiệm làm việc",
      path: `/manage/user/experience/workExperience/${userId}`,
    },
    {
      label: "Kinh nghiệm dự án",
      path: `/manage/user/experience/projectExperience/${userId}`,
    },
    { label: "Công việc", path: `/manage/user/tasks/${userId}` },
  ];
  return (
    <>
      <div>
        <Navbar menuItems={menuUserItems} />

        <Outlet />
      </div>
    </>
  );
}
