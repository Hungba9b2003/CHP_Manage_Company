// src/pages/Project/ManageUser.js (hoặc tên file tương ứng)
import React, { useState, useContext, useEffect } from "react";
import { useParams, useNavigate, Outlet } from "react-router-dom";
import axios from "axios";
import Navbar from "../../Utils/Navbar";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import "../../../Styles/Project/Project.css";
import "../../../Styles/Project/Task.css";

export default function ManageUser() {
  const { projectId } = useParams();
  const {
    API_BACK,
    accessToken,
    userInfor,
    projectSelected,
    setProjectSelectedId,
    setApprovalRequestsCount,
    setMyRequestsCount,
    myRequestsCount,
    approvalRequestsCount,
  } = useContext(AppContext);
  const navigate = useNavigate();

  const [isMember, setIsMember] = useState(false);
  // 👇 BƯỚC 2.1: TẠO STATE MỚI ĐỂ LƯU SỐ LƯỢNG
  const [requestCounts, setRequestCounts] = useState({
    myPendingRequests: 0,
    sentUnprocessedRequests: 0,
  });

  // 👇 BƯỚC 2.2: TẠO HÀM GỌI API ĐẾM SỐ LƯỢNG
  const fetchRequestCounts = async () => {
    if (!accessToken) return;
    try {
      const [pendingResponse, sentResponse] = await Promise.all([
        // Giả sử đây là endpoint của bạn
        axios.get(`${API_BACK}/api/approvals/my-approvals/project`, {
          params: { projectId: Number(projectId) },
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/api/approvals/my-submitted-requests/project`, {
          params: { projectId: Number(projectId) },
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      setRequestCounts({
        myPendingRequests: pendingResponse.data.data.pendingCount || 0,
        sentUnprocessedRequests: sentResponse.data.data.pendingCount || 0,
      });
      setApprovalRequestsCount(pendingResponse.data.data.pendingCount || 0);
      setMyRequestsCount(sentResponse.data.data.pendingCount || 0);
    } catch (error) {
      console.error("Error fetching request counts:", error);
      // Đặt lại số lượng về 0 nếu có lỗi
      setRequestCounts({ myPendingRequests: 0, sentUnprocessedRequests: 0 });
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/projects/${projectId}/permissions`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      const membersList = response.data.data.data[0].permissions || [];
      setIsMember(
        membersList.some((member) => member.userId === userInfor.userId)
      );
    } catch (error) {
      console.error("Error fetching members:", error);
      setIsMember(false);
      return [];
    }
  };

  useEffect(() => {
    if (userInfor) {
      fetchMembers();
      setProjectSelectedId(projectId);
    }
    fetchRequestCounts();
  }, [projectId, userInfor, accessToken]);

  // Hàm xử lý việc quay lại chỉ sử dụng navigate(-1)
  const handleGoBack = () => {
    navigate("/projects/my"); // Quay lại trang trước đó trong lịch sử trình duyệt
  };

  const menuUserItems = [
    {
      icon: <FontAwesomeIcon icon={faArrowLeft} />,
      label: "Quay lại",
      onClick: handleGoBack,
    },
    { label: "Tổng quan", path: `/project/overview/${projectId}` },
    { label: "Thông tin", path: `/project/projectInfo/${projectId}` },
    { label: "Thành viên", path: `/project/members/${projectId}` },
    // Chỉ hiển thị các mục này nếu người dùng là thành viên
    ...(isMember
      ? [
          { label: "Công việc", path: `/project/tasks/${projectId}` },
          {
            label: "Yêu cầu chờ duyệt",
            path: `/project/request/${projectId}`,
            count: approvalRequestsCount,
          },
          {
            label: "Yêu cầu đã gửi",
            path: `/project/request/sent/${projectId}`,
            count: myRequestsCount,
          },
          { label: "Dự án con", path: `/project/subProjects/${projectId}` },
        ]
      : []),
  ];

  return (
    <>
      <div style={{ position: "sticky", top: 0, zIndex: 998 }}>
        <h2 className="project-title">Dự án: {projectSelected?.name}</h2>
        <Navbar
          menuItems={menuUserItems}
          fetchRequestCounts={fetchRequestCounts}
        />
        <div style={{ margin: "16px" }}></div>
        <Outlet />
      </div>
    </>
  );
}
