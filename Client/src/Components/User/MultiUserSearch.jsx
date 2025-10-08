import axios from "axios";
import React, { useEffect, useState, useContext, useCallback } from "react";
import "./../../Styles/MultiUserSearch.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faSlidersH,
  faSearch,
  faAngleLeft,
  faAngleRight,
} from "@fortawesome/free-solid-svg-icons";
import RoleSelectorPopup from "./RoleSelectorPopup";
import ModalAdvancedSearch from "../Admin/ModalAdvancedSearch";
import { AppContext } from "../../Context/AppContext";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";

// Định nghĩa các vai trò đồng bộ với ProjectMembers
const roleDisplayMap = {
  0: "Giám đốc dự án",
  1: "Trưởng nhóm",
  2: "Thành viên",
};

// Định nghĩa tùy chọn vai trò đồng bộ với ProjectMembers
export const availableRolesForDropdown = [
  { value: 0, label: "Giám đốc dự án" },
  { value: 1, label: "Trưởng nhóm" },
  { value: 2, label: "Thành viên" },
];

const optionSearch = [
  { label: "All", value: "all" },
  { label: "Họ và tên", value: "fullname" },
  { label: "Tên đăng nhập", value: "username" },
  { label: "Email", value: "email" },
  { label: "Vai trò", value: "roleName" },
  { label: "Bộ phận", value: "departmentName" },
  { label: "Công ty", value: "companyName" },
];
export default function MultiUserSearch({
  show,
  onClose,
  onConfirm,
  API_BACK,
  accessToken,
  selectedUsers: initiallySelectedProp = [],
  disableRoleSelection = false,
}) {
  const {
    companyList,
    skillList,
    tagList,
    roleList,
    departmentList,
    fetchDepartmentList,
    fetchRoleListData,
    fetchCompanyList,
  } = useContext(AppContext);
  const { projectId } = useParams();
  const [userList, setUserList] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUsers, setSelectedUsers] = useState({});
  const [zoomedImage, setZoomedImage] = useState(null);
  const [rolePopupUserId, setRolePopupUserId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [advancedSearchParams, setAdvancedSearchParams] = useState({});
  const [searchOptionsAll, setSearchOptionsAll] = useState({});
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [searchType, setSearchType] = useState("normal"); // 'normal' hoặc 'advanced'

  useEffect(() => {
    if (show) {
      if (!departmentList || departmentList.length === 0) {
        fetchDepartmentList();
      }
      if (!roleList || roleList.length === 0) {
        fetchRoleListData();
      }
      if (!companyList || companyList.length === 0) {
        fetchCompanyList();
      }
    }
  }, [
    show,
    departmentList,
    roleList,
    companyList,
    fetchDepartmentList,
    fetchRoleListData,
    fetchCompanyList,
  ]);

  const [paramSearch, setParamSearch] = useState({
    roleId: "",
    departmentId: "",
    companyId: "",
    searchBy: "",
  });
  const [initialSelectedUserIds, setInitialSelectedUserIds] = useState(
    new Set()
  );
  const [originalRoleMap, setOriginalRoleMap] = useState({});

  const [size] = useState(9);

  const handleNormalSearch = useCallback(() => {
    setPage(0);
    setAdvancedSearchParams({});
    setActiveSearchTerm(searchTerm.trim());
    setSearchType("normal");
  }, [searchTerm]);

  const handleSelectParam = (param, value) => {
    setParamSearch((prev) => ({ ...prev, [param]: value }));
  };
  const handleCloseAndReset = useCallback(() => {
    setUserList([]);
    setPage(0);
    setTotalPages(1);
    setSelectedUsers({});
    setInitialSelectedUserIds(new Set());
    setSearchTerm("");
    setActiveSearchTerm("");
    setAdvancedSearchParams({});
    setShowAdvancedSearch(false);
    setOriginalRoleMap({});
    setSearchType("normal");
    onClose();
  }, [onClose]);

  const fetchData = useCallback(async () => {
    let request;
    const config = { headers: { Authorization: `Bearer ${accessToken}` } };

    if (searchType === "advanced") {
      const payload = { ...advancedSearchParams, page, size };
      if (payload.projectRole !== null && payload.projectRole !== undefined) {
        payload.projectRole = String(payload.projectRole);
      }
      if (
        payload.constructionLevel !== null &&
        payload.constructionLevel !== undefined
      ) {
        payload.constructionLevel = Number(payload.constructionLevel);
      }
      if (
        payload.minYearsOfExperience !== null &&
        payload.minYearsOfExperience !== undefined
      ) {
        payload.minYearsOfExperience = Number(payload.minYearsOfExperience);
      }
      if (
        payload.maxYearsOfExperience !== null &&
        payload.maxYearsOfExperience !== undefined
      ) {
        payload.maxYearsOfExperience = Number(payload.maxYearsOfExperience);
      }
      request = axios.post(`${API_BACK}/users/advance-search`, payload, config);
    } else {
      // searchType === 'normal'
      const params = {
        searchTerm: activeSearchTerm,
        roleId: paramSearch?.roleId,
        departmentId: paramSearch?.departmentId,
        companyId: paramSearch?.companyId,
        searchBy: paramSearch?.searchBy,
        page,
        size,
      };

      // Lọc bỏ các thuộc tính có giá trị null, undefined, hoặc chuỗi rỗng
      const filteredParams = Object.fromEntries(
        Object.entries(params).filter(([key, value]) => {
          // Kiểm tra cho các trường hợp: null, undefined, và chuỗi rỗng
          return value !== null && value !== undefined && value !== "";
        })
      );

      config.params = filteredParams;
      request = axios.get(`${API_BACK}/users/list`, config);
    }
    try {
      const res = await request;
      if (res.data.success) {
        const responseData = res.data.data;
        setUserList(responseData.data || []);
        setTotalPages(responseData.totalPages || 1);
      } else {
        toast.error(res.data.message || "Lỗi khi tìm kiếm người dùng.");
      }
    } catch (err) {
      console.error("Lỗi khi lấy danh sách user:", err);
      const errorMessage =
        err.response?.data?.message ||
        "Lỗi kết nối khi lấy danh sách người dùng.";
      toast.error(errorMessage);
      setUserList([]);
      setTotalPages(1);
    }
  }, [
    accessToken,
    API_BACK,
    page,
    size,
    advancedSearchParams,
    activeSearchTerm,
    searchType,
  ]);

  const fetchSearchOptions = useCallback(async () => {
    setIsLoadingOptions(true);
    try {
      const response = await axios.get(`${API_BACK}/users/search-options`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (response.data.success) {
        const data = response.data.data;
        setSearchOptionsAll({
          allMajors: data.allMajors.map((item) => ({
            label: item,
            value: item,
          })),
          allRanks: data.allRanks.map((item) => ({ label: item, value: item })),
          allProjectRoles: data.allProjectRoles.map((item) => ({
            label: item.name,
            value: item.id,
          })),
          allProjectTypes: data.allProjectTypes.map((item) => ({
            label: item.name,
            value: item.id,
          })),
          allConstructionLevels: data.allConstructionLevels.map((item) => ({
            label: item.name,
            value: item.id,
          })),
          allCompanies: data.allCompanies,
          allSkills: data.allSkills,
          allTags: data.allTags,
        });
      } else {
        toast.error(response.data.message || "Lỗi khi tải tùy chọn tìm kiếm.");
      }
    } catch (error) {
      console.error("Lỗi khi tải tùy chọn tìm kiếm:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Lỗi kết nối khi tải tùy chọn tìm kiếm.";
      toast.error(errorMessage);
    } finally {
      setIsLoadingOptions(false);
    }
  }, [accessToken, API_BACK]);

  const handleAdvancedSearch = useCallback((params) => {
    setSearchTerm("");
    setActiveSearchTerm("");
    setPage(0);
    setAdvancedSearchParams(params);
    setSearchType("advanced");
    toast.success("Đã áp dụng bộ lọc nâng cao!");
  }, []);

  useEffect(() => {
    if (show) {
      const newInitialMap = {};
      const newOriginalRoleMap = {};
      const newInitialIds = new Set();
      initiallySelectedProp.forEach((user) => {
        newInitialMap[user.userId] = { ...user, role: user.role };
        newInitialIds.add(user.userId);
        newOriginalRoleMap[user.userId] = user.role;
      });
      setSelectedUsers(newInitialMap);
      setInitialSelectedUserIds(newInitialIds);
      setOriginalRoleMap(newOriginalRoleMap);
      fetchData();
    }
  }, [show, initiallySelectedProp, fetchData]);

  useEffect(() => {
    if (show) {
      fetchData();
    }
  }, [page, advancedSearchParams, activeSearchTerm, show, fetchData]);

  useEffect(() => {
    if (show && accessToken) {
      fetchSearchOptions();
    }
  }, [show, accessToken, fetchSearchOptions]);

  const toggleUser = (user) => {
    setSelectedUsers((prev) => {
      const exists = !!prev[user.userId];
      const isInitiallySelected = initialSelectedUserIds.has(user.userId);

      if (exists) {
        if (isInitiallySelected) {
          return prev;
        }
        const updated = { ...prev };
        delete updated[user.userId];
        return updated;
      } else {
        return {
          ...prev,
          [user.userId]: {
            ...user,
            role: disableRoleSelection ? null : 2,
          },
        };
      }
    });
  };

  const handleSaveRole = (userId, newRole) => {
    const currentSelectedUser = selectedUsers[userId];
    const initialRole = originalRoleMap[userId];

    if (newRole === initialRole) {
      toast.info("Không có thay đổi nào được thực hiện.");
      setRolePopupUserId(null);
      return;
    }

    if (newRole === 0) {
      const otherPM = Object.values(selectedUsers).find(
        (user) => user.userId !== userId && user.role === 0
      );
      if (otherPM) {
        toast.error(
          `Vai trò "Giám đốc dự án" đã được gán cho nhân sự ${otherPM.fullName}. Vui lòng chỉ chọn một Giám đốc dự án.`
        );
        setRolePopupUserId(null);
        return;
      }
    }

    setSelectedUsers((prev) => ({
      ...prev,
      [userId]: { ...currentSelectedUser, role: newRole },
    }));

    toast.success(`Đã cập nhật vai trò cho ${currentSelectedUser.fullName}.`);
    setRolePopupUserId(null);
  };

  const handleConfirm = () => {
    const usersToAssign = Object.values(selectedUsers);
    if (usersToAssign.length === 0) {
      toast.warn("Vui lòng chọn ít nhất một nhân sự.");
      return;
    }

    if (disableRoleSelection) {
      const payloadWithFullUserDetail = usersToAssign.map((user) => ({
        userId: user.userId,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        username: user.username,
        roles: [],
      }));
      onConfirm(payloadWithFullUserDetail);
      handleCloseAndReset();
      return;
    }
    const finalPayload = usersToAssign.reduce((acc, user) => {
      const isNewUser = !initialSelectedUserIds.has(user.userId);
      const originalRole = originalRoleMap[user.userId];
      const hasRoleChanged = user.role !== originalRole;

      if (isNewUser) {
        if (user.role === null || user.role === undefined) {
          toast.warn(`Vui lòng gán vai trò cho nhân sự mới: ${user.fullName}`);
          acc = [];
          return acc;
        }
        acc.push({ userId: user.userId, role: user.role, description: "" });
      } else if (hasRoleChanged) {
        const finalRole = user.role === undefined ? 2 : user.role;
        acc.push({ userId: user.userId, role: finalRole, description: "" });
      }
      return acc;
    }, []);

    if (finalPayload.length === 0) {
      toast.info("Không có thay đổi nào để xác nhận.");
      handleCloseAndReset();
      return;
    }

    onConfirm(finalPayload);
    handleCloseAndReset();
  };

  if (!show) return null;

  return createPortal(
    <>
      {zoomedImage && (
        <div
          className="image-zoom-overlay"
          onClick={() => setZoomedImage(null)}
        >
          <img src={zoomedImage} alt="Zoomed" className="image-zoomed" />
        </div>
      )}
      <div className="user-search-modal-overlay">
        <div
          className={`user-search-modal-box ${
            showAdvancedSearch ? "is-expanded" : ""
          }`}
        >
          <button
            className="user-search-modal-box-close"
            onClick={handleCloseAndReset}
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <h2 className="user-search-modal-box-title">
            Chọn nhân sự và vai trò
          </h2>
          <div className="filter-controls" style={{ marginBottom: "10px" }}>
            <select
              value={paramSearch?.roleId}
              onChange={(e) => {
                const roleId = e.target.value;
                handleSelectParam("roleId", roleId);
              }}
            >
              <option value="">Tất cả vai trò</option>
              {roleList &&
                roleList.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
            </select>
            <select
              value={paramSearch?.departmentId}
              onChange={(e) => {
                const departmentId = e.target.value;
                handleSelectParam("departmentId", departmentId);
              }}
            >
              <option value="">Tất cả bộ phận</option>
              {departmentList &&
                departmentList.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
            </select>
            <select
              value={paramSearch?.companyId}
              onChange={(e) => {
                const companyId = e.target.value;
                handleSelectParam("companyId", companyId);
              }}
            >
              <option value="">Tất cả công ty</option>
              {companyList &&
                companyList.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="user-search-header">
            <div className="filter-controls">
              <select
                style={{ marginBottom: "0px", alignItems: "center" }}
                value={paramSearch?.searchBy || ""}
                onChange={(e) => {
                  const searchBy = e.target.value || null;
                  handleSelectParam("sortBy", searchBy);
                }}
              >
                {optionSearch.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm theo từ khóa"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleNormalSearch();
                  }
                }}
              />
              <button
                className="btn btn-primary"
                style={{ width: "50px", height: "40px", marginRight: "0px" }}
                onClick={handleNormalSearch}
              >
                <FontAwesomeIcon icon={faSearch} />
              </button>
            </div>
          </div>
          <button
            className="btn-icon-filter"
            title="Tìm kiếm nâng cao"
            onClick={() => setShowAdvancedSearch((prev) => !prev)}
          >
            <FontAwesomeIcon icon={faSlidersH} />
          </button>
          {showAdvancedSearch && (
            <div className="advanced-search-container">
              <ModalAdvancedSearch
                searchOptionsAll={searchOptionsAll}
                isLoadingOptions={isLoadingOptions}
                onclose={() => setShowAdvancedSearch(false)}
                onSearch={handleAdvancedSearch}
                advancedSearchParams={advancedSearchParams}
                projectId={projectId}
              />
            </div>
          )}
          <div className="user-search-list-container">
            {userList.length > 0 ? (
              userList.map((user) => {
                const isSelected = !!selectedUsers[user.userId];
                const currentRoleInteger = isSelected
                  ? selectedUsers[user.userId].role
                  : null;
                const currentRoleDisplayName =
                  !disableRoleSelection && roleDisplayMap[currentRoleInteger]
                    ? roleDisplayMap[currentRoleInteger]
                    : "Đã chọn";
                const isInitiallySelected = initialSelectedUserIds.has(
                  user.userId
                );
                const canBeDeselected = !isInitiallySelected;
                return (
                  <div
                    key={user.userId}
                    className={`user-search-card ${
                      isSelected ? "selected-user" : ""
                    } ${!canBeDeselected ? "locked-selection" : ""}`}
                    onClick={() => toggleUser(user)}
                  >
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="user-search-avatar"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomedImage(user.avatarUrl);
                      }}
                    />
                    <div className="user-search-info">
                      <div className="user-search-name">{user.fullName}</div>
                      <div className="user-search-username">
                        {user.username}
                      </div>
                      {isSelected && (
                        <div className="user-role-actions">
                          {!disableRoleSelection ? (
                            <span className="user-role-tag">
                              {currentRoleDisplayName}
                            </span>
                          ) : (
                            <span
                              className="user-role-tag"
                              style={{
                                backgroundColor: "#6c757d",
                                color: "white",
                              }}
                            >
                              Đã chọn
                            </span>
                          )}
                          {isSelected &&
                            !disableRoleSelection &&
                            !initialSelectedUserIds.has(user.userId) && (
                              <button
                                className="assign-role-button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRolePopupUserId(user.userId);
                                }}
                              >
                                Gán quyền
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-message">
                Không tìm thấy người dùng nào.
              </div>
            )}
          </div>
          {totalPages > 1 && (
            <div className="pagination-controls">
              <button
                className="pagination-button"
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                disabled={page === 0}
              >
                <FontAwesomeIcon icon={faAngleLeft} />
              </button>
              <span className="pagination-page">
                Trang {page + 1} / {totalPages}
              </span>
              <button
                className="pagination-button"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
                disabled={page >= totalPages - 1}
              >
                <FontAwesomeIcon icon={faAngleRight} />
              </button>
            </div>
          )}
          <div className="user-search-modal-actions">
            <button className="btn btn-danger" onClick={handleCloseAndReset}>
              Hủy
            </button>
            <button className="btn btn-primary" onClick={handleConfirm}>
              Xác nhận
            </button>
          </div>
        </div>
      </div>
      {rolePopupUserId && !disableRoleSelection && (
        <RoleSelectorPopup
          availableRoles={availableRolesForDropdown}
          currentRole={selectedUsers[rolePopupUserId]?.role}
          user={selectedUsers[rolePopupUserId]}
          onClose={() => setRolePopupUserId(null)}
          onSave={(newRole) => handleSaveRole(rolePopupUserId, newRole)}
        />
      )}
    </>,
    document.getElementById("modal-root")
  );
}
