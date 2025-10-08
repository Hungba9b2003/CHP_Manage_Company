import React, {
  createContext,
  useEffect,
  useState,
  useContext,
  useRef,
  useMemo,
} from "react";
import { useParams } from "react-router-dom";
import axios, { all } from "axios";

import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { toast } from "react-toastify";
export const AppContext = createContext();
const REQUIRED_OPERATIONS = new Set([
  "READ",
  "CREATE",
  "UPDATE",
  "SENT_REQUEST",
  "APPROVE",
]);

const statusMap = {
  VERIFIED: { text: "Đã xác minh", color: "#28a745" }, // Green
  PENDING: { text: "Chờ xác minh", color: "#fd7e14" }, // Orange
  REJECTED: { text: "Bị từ chối", color: "#dc3545" }, // Red
  default: { text: "Không xác định", color: "#6c757d" }, // Grey
};
const allMenuPermissionItems = [
  {
    label: "Vai trò",
    path: "/manage/permission/role",
    resourceCodes: ["ROLE"],
  },
  {
    label: "Nhân viên",
    path: "/manage/permission/user",
    resourceCodes: ["PERMISSION"],
  },
];

const allMenuProjectItems = [
  {
    label: "Dự án của tôi",
    path: "/project/my-project",
    resourceCodes: ["PROJECT"],
  },
  {
    label: "Dự án công ty",
    path: "/project/company-project",
    resourceCodes: ["PROJECT"],
  },
  {
    label: "Dự án bộ phận",
    path: "/project/department-project",
    resourceCodes: ["PROJECT"],
  },
];
// Định nghĩa mảng ban đầu, không thay đổi nó trực tiếp
const baseMenuUserItems = [
  { label: "Thông tin cá nhân", path: "/profile/info" },
  { label: "Chứng chỉ", path: "/profile/certificate" },
  { label: "Hợp đồng", path: "/profile/contract" },
  { label: "Kỹ năng", path: "/profile/skills" },
  {
    label: "Kinh nghiệm làm việc",
    path: "/profile/experience/workExperience",
  },
  {
    label: "Kinh nghiệm dự án",
    path: "/profile/experience/projectExperience",
  },
];
let allMenuUserItems = [
  { label: "Thông tin cá nhân", path: "/profile/info" },

  { label: "Chứng chỉ", path: "/profile/certificate" },
  { label: "Hợp đồng", path: "/profile/contract" },
  { label: "Kỹ năng", path: "/profile/skills" },
  {
    label: "Kinh nghiệm làm việc",
    path: "/profile/experience/workExperience",
  },
  {
    label: "Kinh nghiệm dự án",
    path: "/profile/experience/projectExperience",
  },
];
const AppProvider = ({ children }) => {
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const API_BACK = process.env.REACT_APP_BACKEND_URL;
  const API_FRONT = process.env.REACT_APP_FRONTEND_URL;
  const accessToken = Cookies.get("access_token");
  const refreshToken = Cookies.get("refresh_token");
  const [userInforById, setUserInforById] = useState(null);
  const [companyList, setCompanyList] = useState([]);
  const [departmentList, setDepartmentList] = useState([]);
  const [tagList, setTagList] = useState([]);
  const [user, setUser] = useState();
  const [isLogin, setIsLogin] = useState(false);
  const [roleList, setRoleList] = useState([]);
  const [userIdSelected, setUserIdSelected] = useState(null);
  const navigate = useNavigate();
  const [currentPermission, setCurrentPermission] = useState({});
  const [show, setShow] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [zoomedImage, setZoomedImage] = useState(null);
  const [skillList, setSkillList] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const isFetched = useRef(false);
  const [userInfor, setUserInfor] = useState();
  const [userInforFull, setUserInforFull] = useState();
  const [memberByProjectId, setMemberByProjectId] = useState([]);
  const [projectSelected, setProjectSelected] = useState(null);
  const [projectSelectedId, setProjectSelectedId] = useState(null);

  const [backUrl, setBackUrl] = useState(Cookies.get("back_url"));
  const [approvalRequestsCount, setApprovalRequestsCount] = useState(0);
  const [myRequestsCount, setMyRequestsCount] = useState(0);
  if (!refreshToken) {
    Cookies.remove("access_token");
    Cookies.remove("refresh_token");
  }
  const checkPermission = (userRoles, resourceCode) => {
    if (!userRoles || userRoles.length === 0 || !resourceCode) return false;

    for (const role of userRoles) {
      if (Array.isArray(role.resources)) {
        for (const resource of role.resources) {
          if (
            resource.code === resourceCode &&
            Array.isArray(resource.permissions)
          ) {
            for (const permission of resource.permissions) {
              if (REQUIRED_OPERATIONS.has(permission.operation)) {
                return true;
              }
            }
          }
        }
      }
    }
    return false;
  };

  const filterMenuByPermissions = (menuItems, roles) => {
    if (!roles) return [];
    return menuItems.filter((item) => {
      if (!item.resourceCodes || item.resourceCodes.length === 0) return true;
      return item.resourceCodes.some((code) => checkPermission(roles, code));
    });
  };

  //fuction
  const handleLogout = () => {
    Cookies.remove("access_token");
    setUser(null);
  };

  const menuSkillItems = [
    { label: "Danh sách kỹ năng", path: "/manage/skills" },
    // { label: "Kỹ năng nhân viên", path: "/skills/add" },
  ];

  const menuPermissionItems = useMemo(
    () => filterMenuByPermissions(allMenuPermissionItems, currentUserRole),
    [currentUserRole]
  );
  const menuProject = useMemo(
    () => filterMenuByPermissions(allMenuProjectItems, currentUserRole),
    [currentUserRole]
  );
  // SỬA ĐỔI: Sử dụng useMemo để tạo menuUserItems
  const menuUserItems = useMemo(() => {
    let items = [...baseMenuUserItems]; // Tạo một bản sao

    // Kiểm tra nếu người dùng không thuộc phòng ban nào, thì loại bỏ các mục
    if (!userInforFull?.data?.organizationalRoles?.department) {
      items = items.filter(
        (item) =>
          item.path !== "/profile/certificate" &&
          item.path !== "/profile/skills" &&
          item.path !== "/profile/experience/workExperience" &&
          item.path !== "/profile/experience/projectExperience"
      );
    }

    // Thêm mục phòng ban nếu có
    if (userInforFull?.data?.organizationalRoles?.department) {
      items.push({
        label: userInforFull.data.organizationalRoles.department.name,
        path: `/departments/${userInforFull.data.organizationalRoles.department.id}`,
      });
    }
    return items;
  }, [userInforFull]);

  const handleZoomImage = (url) => setZoomedImage(url);
  const closeZoomImage = () => setZoomedImage(null);

  const colors = [
    "#FF5733", // đỏ cam
    "#33FF57", // xanh lá tươi
    "#3357FF", // xanh dương
    "#F1C40F", // vàng sáng
    "#9B59B6", // tím nhạt
    "#1ABC9C", // ngọc lam
    "#E74C3C", // đỏ tươi
    "#2ECC71", // xanh lá
    "#3498DB", // xanh da trời
    "#E67E22", // cam
    "#95A5A6", // xám sáng
    "#34495E", // xanh đậm
    "#16A085", // xanh ngọc
    "#27AE60", // xanh lục
    "#2980B9", // xanh navy
    "#8E44AD", // tím đậm
    "#D35400", // cam đất
    "#C0392B", // đỏ đậm
    "#BDC3C7", // xám nhạt
    "#7F8C8D", // xám tro
  ];
  const colorWithBackground = (hex) => {
    // Tạo màu nền mờ bằng cách thêm alpha vào mã HEX (22 = ~13% opacity)
    return hex + "22";
  };
  const fetchTagList = async () => {
    try {
      const response = await fetch(`${API_BACK}/certificate-tags/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await response.json();
      setTagList(data.data || []);
    } catch (error) {
      console.error("Error fetching tag dropdown:", error);
    }
  };

  const fetchUserInforById = async (userId) => {
    try {
      const userInfoRes = await axios.get(`${API_BACK}/users/${userId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setUserInforById(userInfoRes.data.data.userInfo || {});
    } catch (error) {
      console.error("Error fetching user info:", error);
    }
  };
  const fetchUserInfo = async () => {
    try {
      const userInfoRes = await axios.get(`${API_BACK}/users/profile`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (userInfoRes.data.success) {
        setUserInfor(userInfoRes.data.data || {});
        setUserInforFull(userInfoRes.data || {});
      } else {
        console.error("Failed to fetch user info:", userInfoRes.data.message);
      }
    } catch (error) {
      console.error("Error fetching user info:", error);
    }
  };
  const fetchDepartmentList = async () => {
    try {
      const response = await axios.get(`${API_BACK}/departments`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.data.success) {
        setDepartmentList(response.data.data.departments || []);
      } else {
        setDepartmentList([]);
      }
    } catch (error) {
      setDepartmentList([]);
    }
  };

  const fetchRoleListData = async () => {
    try {
      const roleListRes = await axios.get(`${API_BACK}/authz/roles`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const roles = roleListRes.data.data;

      // Gán textColor và backgroundColor
      const colorRole = roles.map((role, index) => {
        const hexColor = colors[index % colors.length];
        return {
          ...role,
          textColor: hexColor,
          backgroundColor: colorWithBackground(hexColor),
        };
      });
      setRoleList(colorRole);
    } catch (error) {
      console.error("Error in AppProvider:", error);
    }
  };

  const fetchCompanyList = async () => {
    try {
      const response = await axios.get(`${API_BACK}/companies`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.data.success) {
        setCompanyList(response.data.data.companies || []);
      } else {
        setCompanyList([]);
      }
    } catch (err) {
      setCompanyList([]);
    }
  };

  const fetchSkillListData = async () => {
    try {
      const skillListRes = await axios.get(`${API_BACK}/skills`, {
        params: {
          size: 1000,
          page: 0,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setSkillList(skillListRes.data.data.data || []);
    } catch (error) {
      console.error("Error fetching skill list:", error);
      toast.error(
        "Lỗi khi lấy danh sách kỹ năng. " + error.response.data.message
      );
    }
  };
  const fetchProjectById = async () => {
    try {
      const res = await axios.get(`${API_BACK}/projects/${projectSelectedId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        const data = res.data.data;
        setProjectSelected(data);
      }
    } catch (err) {
      console.error("Lỗi khi tải chi tiết dự án:", err);
      setProjectSelected(null);
    } finally {
    }
  };
  function processPermissions(data) {
    const processed = {};

    // Hàm helper để xử lý một mảng các resource/permission
    const handleResources = (resources) => {
      for (const resource of resources) {
        const resourceCode = resource.code;

        if (!processed[resourceCode]) {
          processed[resourceCode] = {
            description: resource.description,
            canView: false,
            canCreate: false,
            canUpdate: false,
            canDelete: false,
            canApprove: false,
            canSendRequest: false,
          };
        }

        for (const p of resource.permissions) {
          switch (p.operation) {
            case "READ":
              processed[resourceCode].canView = true;
              break;
            case "CREATE":
              processed[resourceCode].canCreate = true;
              break;
            case "UPDATE":
              processed[resourceCode].canUpdate = true;
              break;
            case "DELETE":
              processed[resourceCode].canDelete = true;
              break;
            case "SENT_REQUEST":
              processed[resourceCode].canSendRequest = true;
              break;
            case "APPROVE":
              processed[resourceCode].canApprove = true;
              break;
          }
        }
      }
    };

    // 1. Xử lý các quyền từ mảng "roles"
    const allRoles = data?.roles || [];
    for (const role of allRoles) {
      if (role.resources) {
        handleResources(role.resources);
      }
    }

    // 2. Xử lý các quyền được cấp trực tiếp từ mảng "permissions"
    const directPermissions = data?.permissions || [];
    if (directPermissions) {
      handleResources(directPermissions);
    }

    // 3. Xử lý logic đặc biệt cho AUDIT_LOG (giữ nguyên)
    if (processed["AUDIT_LOG"]?.canView) {
      processed["AUDIT_LOG"].canViewHistory = true;
    }

    return processed;
  }
  const fetchUnreadNotificationCount = async () => {
    if (!accessToken) return;

    try {
      const response = await axios.get(
        `${API_BACK}/notifications/unread-count`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setUnreadNotificationCount(response.data.data);
    } catch (error) {
      console.error("Lỗi khi tải thông báo", error.response.data.message);
    }
  };
  const fetchPermissionOfUser = async () => {
    if (!accessToken) return;
    try {
      const response = await axios.get(
        `${API_BACK}/authz/users/resources/currentUser`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setCurrentPermission(processPermissions(response.data.data));
      setCurrentUserRole(response.data.data.roles);
    } catch (error) {
      console.error("Error fetching user role:", error);
      toast.error(
        "Lỗi khi lấy quyền hạn người dùng. " + error.response.data.message
      );
    }
  };
  useEffect(() => {
    if (!accessToken) return;
    if (!userIdSelected) return;
    if (userIdSelected) {
      fetchUserInforById(userIdSelected);
    }
  }, [userIdSelected, accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    if (!projectSelectedId) return;
    fetchProjectById();
  }, [projectSelectedId, accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    fetchUserInfo();
    fetchPermissionOfUser();
  }, [accessToken, API_BACK]);

  if (currentPermission?.USER?.canView) {
    allMenuUserItems.push({ label: "CÔng việc", path: "/manage/tasks" });
  }
  return (
    <AppContext.Provider
      value={{
        projectSelected,
        setProjectSelectedId,
        memberByProjectId,
        setMemberByProjectId,
        accessToken,
        user,
        setUser,
        roleList,
        colors,
        API_BACK,
        API_FRONT,
        show,
        statusMap,
        currentPermission,

        isLogin,
        setIsLogin,
        setShow,
        userInforFull,
        currentUserRole,
        menuPermissionItems,
        fetchDepartmentList,
        departmentList,
        setCurrentUserRole,
        skillList,
        tagList,
        setSkillList,
        handleLogout,
        zoomedImage,
        userInforById,
        selectedUserId,
        setSelectedUserId,
        userInfor,
        setUserIdSelected,
        userIdSelected,
        setUserInforById,
        companyList,
        handleZoomImage,
        closeZoomImage,
        menuUserItems,
        menuSkillItems,
        menuProject,

        setApprovalRequestsCount,
        approvalRequestsCount,
        myRequestsCount,
        setMyRequestsCount,

        backUrl,
        setBackUrl,

        unreadNotificationCount,
        fetchUnreadNotificationCount,
        fetchUserInforById,
        fetchUserInfo,
        fetchCompanyList,
        fetchProjectById,
        fetchRoleListData,
        fetchSkillListData,
      }}
    >
      {children}
      {zoomedImage && (
        <div className="image-zoom-overlay" onClick={closeZoomImage}>
          <img src={zoomedImage} alt="Zoomed" className="image-zoomed" />
        </div>
      )}
    </AppContext.Provider>
  );
};

export default AppProvider;
