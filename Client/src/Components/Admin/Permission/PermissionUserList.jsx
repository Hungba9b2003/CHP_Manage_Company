import React, { useEffect, useState, useContext, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faHistory,
  faSearch,
  faSort,
  faSortUp,
  faSortDown,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import PermissionUserHistory from "./PermissionUserHistory";
import PermissionTableUser from "./ModalPermissionUserDetail";
import { toast } from "react-toastify";

export default function PermissionUser() {
  const {
    API_BACK,
    accessToken,
    currentPermission,
    roleList,
    fetchRoleListData,
    fetchCompanyList,
    companyList,
    departmentList,
    fetchDepartmentList,
  } = useContext(AppContext);

  const [isLoading, setIsLoading] = useState(true);
  const [userList, setUserList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");

  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const optionSearch = [
    { label: "All", value: "all" },
    { label: "Họ và tên", value: "fullname" },
    { label: "Tên đăng nhập", value: "username" },
    { label: "Email", value: "email" },
    { label: "Vai trò", value: "role" },
    { label: "Bộ phận", value: "department" },
    { label: "Công ty", value: "company" },
  ];
  const [selectedOptionSearch, setSelectedOptionSearch] = useState(
    optionSearch[0]
  );
  const [sortBy, setSortBy] = useState("username");
  const [sortDir, setSortDir] = useState("asc");

  const [modalOpenDetail, setModalOpenDetail] = useState(false);
  const [modalOpenHistory, setModalOpenHistory] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Thêm state mới để lưu permissions của các role đã tải
  const [rolePermissions, setRolePermissions] = useState({});

  useEffect(() => {
    if (!roleList || roleList.length === 0) fetchRoleListData();
    if (!companyList || companyList.length === 0) fetchCompanyList();
    if (!departmentList || departmentList.length === 0) fetchDepartmentList();
  }, [
    fetchRoleListData,
    fetchCompanyList,
    fetchDepartmentList,
    roleList,
    companyList,
    departmentList,
  ]);

  const fetchPermissions = async () => {
    setIsLoading(true);
    try {
      const params = {
        page: currentPage - 1,
        size: size,
        sortBy: sortBy,
        sortDir: sortDir,
        searchTerm: searchTerm.trim(),
        searchBy: selectedOptionSearch.value,
      };

      if (selectedRoleId) params.roleId = selectedRoleId;
      if (selectedDepartmentId) params.departmentId = selectedDepartmentId;
      if (selectedCompanyId) params.companyId = selectedCompanyId;

      const filteredParams = Object.fromEntries(
        Object.entries(params).filter(
          ([_, value]) => value !== null && value !== undefined && value !== ""
        )
      );

      const res = await axios.get(`${API_BACK}/users/list`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: filteredParams,
      });

      const resData = res.data.data;
      const users = resData.data.map((user) => ({
        ...user,
        roles: user.roleName
          ? user.roleName.split(",").map((role) => role.trim())
          : [],
      }));
      setUserList(users);
      setTotalPages(resData.totalPages);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      toast.error("Lỗi khi lấy danh sách người dùng.");
      setUserList([]);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // This effect runs only when currentPage, sortBy, or sortDir changes,
    // or when any of the filter selects change.
    // It's separated from the search input to avoid API calls on every keystroke.
    fetchPermissions();
  }, [currentPage, accessToken, API_BACK]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchPermissions();
  };

  const handleSort = (columnId) => {
    if (sortBy === columnId) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortBy(columnId);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const headers = [
    {
      key: "stt",
      label: "STT",
      sortable: false,
      width: "5%",
      minWidth: "40px",
    },
    {
      key: "fullName",
      label: "Tên",
      sortable: true,
      width: "15%",
      minWidth: "150px",
    },
    {
      key: "username",
      label: "Username",
      sortable: true,
      width: "15%",
      minWidth: "100px",
    },
    {
      key: "email",
      label: "Email",
      sortable: true,
      width: "15%",
      minWidth: "150px",
    },
    {
      key: "roles",
      label: "Vai trò",
      sortable: false,
      width: "20%",
      minWidth: "220px",
    },

    {
      key: "department",
      label: "Bộ phận",
      sortable: false,
      width: "20%",
      minWidth: "200px",
    },

    {
      key: "company",
      label: "Công ty",
      sortable: false,
      width: "20%",
      minWidth: "200px",
    },
    {
      key: "actions",
      label: "Hành động",
      sortable: false,
      width: "30%",
      minWidth: "250px",
      align: "center",
    },
  ];

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const handleFilterChange =
    (setter, resetPage = true) =>
    (e) => {
      setter(e.target.value);
      if (resetPage) {
        setCurrentPage(1);
      }
    };

  const handleSelectOptionSearch = (e) => {
    const selectedValue = e.target.value;
    const selected = optionSearch.find(
      (option) => option.value === selectedValue
    );
    setSelectedOptionSearch(selected);
    setCurrentPage(1);
  };

  const handleViewDetail = (user) => {
    setSelectedUser(user);
    setModalOpenDetail(true);
  };

  const handleViewHistory = (user) => {
    setSelectedUser(user);
    setModalOpenHistory(true);
  };

  const closeModal = () => {
    setModalOpenDetail(false);
    setSelectedUser(null);
  };

  const closeModalHistory = () => setModalOpenHistory(false);
  const savePermission = () => fetchPermissions();

  const renderSortIcon = (columnKey) => {
    if (sortBy === columnKey) {
      return sortDir === "asc" ? (
        <FontAwesomeIcon icon={faSortUp} />
      ) : (
        <FontAwesomeIcon icon={faSortDown} />
      );
    }
    return null;
  };

  if (isLoading || !currentPermission) {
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

  if (!currentPermission?.PERMISSION?.canView) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <p>Bạn không có quyền truy cập vào trang này.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div className="base-header">
        <div className="base-actions">
          <div className="filter-controls">
            <select
              value={selectedRoleId}
              onChange={handleFilterChange(setSelectedRoleId)}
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
              value={selectedDepartmentId}
              onChange={handleFilterChange(setSelectedDepartmentId)}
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
              value={selectedCompanyId}
              onChange={handleFilterChange(setSelectedCompanyId)}
            >
              <option value="">Tất cả công ty</option>
              {companyList &&
                companyList.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
            </select>
            <select
              style={{ marginBottom: "0px", alignItems: "center" }}
              value={selectedOptionSearch?.value || ""}
              onChange={handleSelectOptionSearch}
            >
              {optionSearch.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Nội dung tìm kiếm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch();
                  }
                }}
              />
              <button
                className="btn btn-primary"
                style={{ width: "50px", height: "40px", marginRight: "0px" }}
                onClick={handleSearch}
              >
                <FontAwesomeIcon icon={faSearch} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
        <table className="table-custom" style={{ width: "100%" }}>
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  style={{
                    width: header.width,
                    textAlign: header.align || "left",
                    minWidth: header.minWidth || "auto",
                  }}
                  className={header.sortable ? "sortable-header" : ""}
                  onClick={() => header.sortable && handleSort(header.key)}
                >
                  {header.label} {renderSortIcon(header.key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {userList.length > 0 ? (
              userList.map((user, index) => (
                <tr key={user.userId} className="base-row">
                  <td data-label="STT">
                    {(currentPage - 1) * size + index + 1}
                  </td>
                  <td data-label="FullName">{user.fullName}</td>
                  <td data-label="Username">{user.username}</td>
                  <td data-label="Email">{user.email}</td>
                  <td data-label="Vai trò">
                    {user.roles.map((role, idx) => {
                      const matched = roleList.find((r) => r.name === role);
                      return (
                        <span
                          className="role-ui"
                          key={idx}
                          style={{
                            color: matched?.textColor || "#000",
                            backgroundColor: matched?.backgroundColor || "#eee",
                            padding: "4px 8px",
                            borderRadius: "12px",
                            fontWeight: "bold",
                            fontSize: "0.875rem",
                            marginRight: "6px",
                            display: "inline-block",
                            marginBottom: "6px",
                          }}
                        >
                          {role}
                        </span>
                      );
                    })}
                  </td>
                  <td data-label="Bộ phận">{user.departmentName}</td>
                  <td data-label="Công ty">{user.companyName}</td>
                  <td data-label="Thao tác" style={{ textAlign: "center" }}>
                    {currentPermission?.PERMISSION?.canView && (
                      <button
                        className="btn btn-primary"
                        onClick={() => handleViewDetail(user)}
                        title={`Xem chi tiết nhân viên ${user.fullName}`}
                      >
                        <FontAwesomeIcon icon={faEye} /> Xem
                      </button>
                    )}
                    {currentPermission?.AUDIT_LOG?.canView && (
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleViewHistory(user)}
                        title={`Xem lịch sử phân quyền của nhân viên ${user.fullName}`}
                      >
                        <FontAwesomeIcon icon={faHistory} /> Lịch sử
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={headers.length} className="no-results">
                  Không tìm thấy nhân viên phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="employees-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(currentPage - 1)}
          >
            &lt;
          </button>
          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            return (
              <button
                key={page}
                className={`btn-pagination ${
                  currentPage === page ? "active" : ""
                }`}
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(currentPage + 1)}
          >
            &gt;
          </button>
        </div>
      )}
      {modalOpenDetail && (
        <PermissionTableUser
          user={selectedUser}
          userId={selectedUser?.userId}
          onClose={closeModal}
          onSave={savePermission}
        />
      )}
      {modalOpenHistory && (
        <PermissionUserHistory
          user={selectedUser}
          userId={selectedUser?.userId}
          onClose={closeModalHistory}
        />
      )}
    </div>
  );
}

const styles = `
.sortable-header {
  cursor: pointer;
  transition: background-color 0.2s;
}
.sortable-header:hover {
  background-color: #f0f0f0;
}
`;

const styleSheet = document.createElement("style");
styleSheet.type = "text/css";
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);
