import React, { useContext, useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useNavigate,
} from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCaretLeft, faCaretRight } from "@fortawesome/free-solid-svg-icons";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Skill from "./Components/Category/Skill/SkillList";
import { AppContext } from "./Context/AppContext";
import Sidebar from "./Components/Utils/Sidebar";
import Navbar from "./Components/Utils/Navbar";
import Header from "./Components/Utils/Header";
import Home from "./Pages/HomePage";

import CertificateStandard from "./Components/Category/CertificateStandard/CertificateStandard";

import Authentication from "./Pages/AuthenticationPage";
import Login from "./Components/Authentication/Login";
import GoogleCallback from "./Components/Authentication/GoogleCallback";
import UserList from "./Components/Admin/UserList";
import Profile from "./Components/User/Profile/Profile";
import PermissionRole from "./Components/Admin/Permission/PermissionRoleList";
import Companies from "./Components/Company/Companies";
import CompanyDetailsWrapper from "./Components/Company/CompanyDetailsWrapper.jsx";
import CompanyDetailView from "./Components/Company/CompanyDetailView";
import CompanyPersonnelTab from "./Components/Company/CompanyPersonnelTab";
import Department from "./Components/Department/Department";
import PermissionUser from "./Components/Admin/Permission/PermissionUserList";
import Certificate from "./Components/User/Certificate/CertificateList";
import WorkExperience from "./Components/User/Experience/WorkExperienceList";
import ContractList from "./Components/User/Contract/ContractList";
import ManageUser from "./Components/Admin/ManageUser";
import ManageTask from "./Components/User/Tasks/TaskList.jsx";
import ProjectExperience from "./Components/User/Experience/ProjectExperienceList";
// import ProjectList from "./Components/Project/ProjectList";
import Projects from "./Components/Project/Projects";
import Overview from "./Components/Project/DetailProject/ProjectOverview";
import ProjectMembers from "./Components/Project/DetailProject/ProjectMembers";
import ProjectDetailNavbar from "./Components/Project/DetailProject/ProjectDetailNavbar";
import TaskList from "./Components/Project/DetailProject/Task/TaskList";
import SubProjects from "./Components/Project/DetailProject/SubProjects";
import ProjectInfor from "./Components/Project/DetailProject/ProjectInfor";

import ProjectAllCompany from "./Components/Project/ProjectAllCompany";
import UserProject from "./Components/Project/UserProject";
import DepartmentProject from "./Components/Project/DepartmentProject";
import CompanyProject from "./Components/Project/CompanyProject";
import Request from "./Components/Request/Requests";
import PendingRequestList from "./Components/Request/PendingRequestList";
import SentRequestList from "./Components/Request/SentRequestList";
import ProcessedRequestList from "./Components/Request/ProcessedRequestList";

import Notification from "./Components/Notification/Notification";
import NotificationNavbar from "./Components/Admin/Notification/NotificationNavbar";
import NotificationAdmin from "./Components/Admin/Notification/NotificationAdmin";
import NotificationTemplate from "./Components/Admin/Notification/NotificationTemplate";
import "./App.css";
import { Outlet, Navigate } from "react-router-dom";
import { matchPath, useLocation } from "react-router-dom";

import SkillUser from "./Components/User/Skill/SkillList";
import MySentRequests from "./Components/Project/DetailProject/MySentRequest";
import RequestsToApprove from "./Components/Project/DetailProject/RequestToApprove";
import AllCompanyContractList from "./Components/Contract/AllCompanyContractList";

import CategoryNavbar from "./Components/Category/CategoryNavbar";
import CategoryCompany from "./Components/Category/Company/CategoryCompany";
import Tag from "./Components/Category/Tag/Tag";
import CategoryProject from "./Components/Category/Project/CategoryProject";
import Homepage from "./Pages/HomePage";

const MainLayout = () => {
  const [isOpen, setIsOpen] = useState(true);
  const toggleSidebar = () => {
    setIsOpen(!isOpen);
    setIsAnimating(true);
  };
  const [isAnimating, setIsAnimating] = useState(false);
  const {
    menuUserItems,
    menuSkillItems,
    menuPermissionItems,
    menuProjectItems,
    currentUserRole,
    userInfor,
  } = useContext(AppContext);
  const location = useLocation();

  const showNavbarUserPaths = [
    "/profile/info",
    "/profile/certificate",
    "/profile/experience/workExperience",
    "/profile/experience/projectExperience",
    "/profile/contract",
    "/profile/skills",
  ];

  const showNavbarProject = [
    "/project/my-project",
    "/project/company-project",
    "/project/department-project",
  ];

  const showNavbarSkillPaths = ["/manage/skills"];

  const showNavbarPermissionPaths = [
    "/manage/permission/role",
    "/manage/permission/user",
  ];

  // Thêm đường dẫn cho Request vào đây nếu bạn muốn Navbar dùng chung
  const showNavbarRequestPaths = [
    //
    "/manage/requests",
    "/manage/requests/all",
  ];

  const shouldShowProjectNavbar = showNavbarProject.includes(location.pathname);
  const shouldShowUserNavbar = showNavbarUserPaths.includes(location.pathname);
  const shouldShowSkillNavbar = showNavbarSkillPaths.includes(
    location.pathname
  );
  const shouldShowPermissionNavbar = showNavbarPermissionPaths.includes(
    location.pathname
  );
  if (!userInfor || !userInfor.roles) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <div
        style={{
          display: "flex",
          overflow: "hidden",
          backgroundColor: "#E6EFF5",
        }}
      >
        <Sidebar
          userRoles={currentUserRole}
          toggleSidebar={toggleSidebar}
          isOpenSidebar={isOpen}
        />
        <button
          className={`sidebar-toggle-btn-laptop-${isOpen ? "open" : "close"}`}
          title={isOpen ? "Thu gọn thanh bên" : "Mở rộng thanh bên"}
          onClick={toggleSidebar}
        >
          <FontAwesomeIcon icon={isOpen ? faCaretLeft : faCaretRight} />
        </button>
        <main
          className="main-content"
          style={{
            flexGrow: 1,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            className="content-container"
            style={{ flexGrow: 1, overflow: "auto" }}
          >
            {shouldShowUserNavbar && (
              <Navbar
                menuItems={
                  userInfor.roles.length > 0
                    ? menuUserItems
                    : menuUserItems.slice(0, 1)
                }
              />
            )}
            {shouldShowSkillNavbar && <Navbar menuItems={menuSkillItems} />}
            {shouldShowPermissionNavbar && (
              <Navbar menuItems={menuPermissionItems || []} />
            )}
            {shouldShowProjectNavbar && <Navbar menuItems={menuProjectItems} />}

            <div style={{ flexGrow: 1, overflow: "auto" }}>
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </>
  );
};

function RequireAuth({ accessToken }) {
  const { userInfor } = useContext(AppContext);
  const location = useLocation(); // Hook để lấy thông tin về URL hiện tại

  // 1. Nếu chưa có accessToken, chuyển hướng về trang đăng nhập
  if (!accessToken) {
    return <Navigate to="/authentication/login" replace />;
  }

  // 2. Nếu đã đăng nhập nhưng thông tin người dùng chưa tải xong, hiển thị loading
  // Điều này quan trọng để tránh việc kiểm tra roles khi userInfor còn null
  if (!userInfor) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải dữ liệu người dùng...</p>
        </div>
      </div>
    );
  }

  // 3. Nếu userInfor.roles là mảng rỗng
  if (userInfor.roles && userInfor.roles.length === 0) {
    // Kiểm tra nếu trang hiện tại KHÔNG PHẢI là trang profile
    if (location.pathname !== "/profile/info") {
      // Chuyển hướng người dùng về trang profile của họ
      return <Navigate to="/profile/info" replace />;
    }
  }

  // 4. Nếu tất cả điều kiện đều qua, cho phép truy cập vào trang
  return <Outlet />;
}
function App() {
  const { checkTokenExpiration, accessToken, user, selectedUserId } =
    useContext(AppContext);
  const navigate = useNavigate();

  return (
    <>
      <Routes>
        <Route path="/authentication" element={<Authentication />}>
          <Route path="login" element={<Login />} />
        </Route>
        <Route path="/google-callback" element={<GoogleCallback />} />

        <Route element={<RequireAuth accessToken={accessToken} />}>
          <Route element={<MainLayout />}>
            <Route path="/notification" element={<Notification />} />
            <Route path="/" element={<Homepage />} />
            {/* Manage permission */}
            <Route path="/manage">
              <Route
                path="standards-certificate"
                element={<CertificateStandard />}
              />
              <Route path="contracts" element={<AllCompanyContractList />} />
              <Route path="permission/role" element={<PermissionRole />} />
              <Route path="permission/user" element={<PermissionUser />} />
              <Route path="department" element={<Department />} />
              <Route path="companies">
                <Route index element={<Companies />} />
                <Route path=":companyId" element={<CompanyDetailsWrapper />}>
                  <Route index element={<CompanyDetailView />} />
                  <Route path="personnel" element={<CompanyPersonnelTab />} />
                </Route>
              </Route>

              <Route path="employees" element={<UserList />} />
              <Route path="notification" element={<NotificationNavbar />}>
                <Route path="" element={<NotificationAdmin />} />
                <Route
                  path="notification-templates"
                  element={<NotificationTemplate />}
                />
              </Route>

              {/* Manage user  */}
              <Route path="user" element={<ManageUser />}>
                <Route path="profile/:userId" element={<Profile />} />
                <Route path="certificate/:userId" element={<Certificate />} />
                <Route
                  path="experience/workExperience/:userId"
                  element={<WorkExperience />}
                />
                <Route
                  path="experience/projectExperience/:userId"
                  element={<ProjectExperience />}
                />
                <Route path="contract/:userId" element={<ContractList />} />
                <Route path="skills/:userId" element={<SkillUser />} />
                <Route path="tasks/:userId" element={<ManageTask />} />
              </Route>
            </Route>

            <Route path="/profile">
              <Route path="info" element={<Profile />} />
              <Route
                path="certificate"
                element={<Certificate userId={selectedUserId} />}
              />
              <Route
                path="contract"
                element={<ContractList userId={selectedUserId} />}
              />
              <Route
                path="experience/workExperience"
                element={<WorkExperience />}
              />
              <Route
                path="experience/projectExperience"
                element={<ProjectExperience />}
              />
              <Route path="skills" element={<SkillUser />} />
            </Route>
            <Route path="/projects" element={<Projects />}>
              <Route index element={<Navigate to="all" replace />} />
              <Route path="all" element={<ProjectAllCompany />} />
              <Route path="my" element={<UserProject />} />
              <Route path="department" element={<DepartmentProject />} />
              <Route path="company" element={<CompanyProject />} />
            </Route>

            <Route path="category" element={<CategoryNavbar />}>
              <Route index element={<Navigate to="company" replace />} />
              <Route path="company" element={<CategoryCompany />} />
              <Route path="tag" element={<Tag />} />
              <Route path="skill" element={<Skill />} />
              <Route
                path="certificate-standard"
                element={<CertificateStandard />}
              />
              <Route path="project" element={<CategoryProject />} />
            </Route>

            <Route path="/project" element={<ProjectDetailNavbar />}>
              <Route path="overview/:projectId" element={<Overview />} />
              <Route path="projectinfo/:projectId" element={<ProjectInfor />} />
              <Route path="tasks/:projectId" element={<TaskList />} />
              {/* <Route path="tasks/my/:projectId" element={<MyTaskList />} /> */}
              <Route path="members/:projectId" element={<ProjectMembers />} />
              <Route path="contract/:projectId" element={""} />
              <Route path="subProjects/:projectId" element={<SubProjects />} />
              <Route path="workSpace/:projectId" element={""} />
              <Route
                path="request/:projectId"
                element={<RequestsToApprove />}
              />
              <Route
                path="request/sent/:projectId"
                element={<MySentRequests />}
              />
            </Route>

            <Route path="/manage/requests" element={<Request />}>
              <Route index element={<PendingRequestList />} />
              <Route path="pending" element={<PendingRequestList />} />
              <Route path="sent" element={<SentRequestList />} />
              <Route path="processed" element={<ProcessedRequestList />} />
            </Route>
          </Route>
        </Route>
      </Routes>

      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        style={{ marginTop: "5rem" }}
      />
    </>
  );
}

export default App;
