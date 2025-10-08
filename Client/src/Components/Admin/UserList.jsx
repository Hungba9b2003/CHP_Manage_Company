import React, { useEffect, useState, useContext } from "react";
import "./../../Styles/Employees.css";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPen,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import {
  faPlus,
  faFileExport,
  faSearch,
  faSlidersH,
  faSort,
  faSortUp,
  faAngleLeft,
  faAngleRight,
  faSortDown,
} from "@fortawesome/free-solid-svg-icons";
import Select from "react-select";
import { AppContext } from "../../Context/AppContext";
import { library } from "@fortawesome/fontawesome-svg-core";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import axios from "axios";
import ModalAdvancedSearch from "./ModalAdvancedSearch";
library.add(faPen, faTrash, faPlus, faFileExport, faSearch);
const optionSearch = [
  { label: "All", value: "all" },
  { label: "Họ và tên", value: "fullname" },
  { label: "Tên đăng nhập", value: "username" },
  { label: "Email", value: "email" },
  { label: "Vai trò", value: "role" },
  { label: "Bộ phận", value: "department" },
  { label: "Công ty", value: "company" },
];

export default function UserList() {
  const [searchOptionsAll, setSearchOptionsAll] = useState({});
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [itemsPerPage, setItemsPerPage] = useState(10); // Số lượng nhân sự hiển thị mỗi trang
  const [totalPages, setTotalPages] = useState(1);

  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const [advancedSearchParams, setAdvancedSearchParams] = useState({});
  const [employeesList, setEmployeeList] = useState([]);
  const [modalAdvancedSearch, setModalAdvancedSearch] = useState(false);
  const currentEmployees = employeesList;
  const [sortBy, setSortBy] = useState("fullName"); // Cột sắp xếp mặc định
  const [sortDir, setSortDir] = useState("asc"); // Hướng sắp xếp mặc định
  const [selectedOptionSearch, setSelectedOptionSearch] = useState(
    optionSearch[0]
  );
  const navigate = useNavigate();
  const {
    API_BACK,
    accessToken,
    skillList,
    tagList,
    currentPermission,
    companyList,
    roleList,
    departmentList,
    fetchDepartmentList,
    fetchRoleListData,
    fetchCompanyList,
  } = useContext(AppContext);
  const [paramSearch, setParamSearch] = useState({
    roleId: "",
    departmentId: "",
    companyId: "",
    searchBy: "",
  });

  useEffect(() => {
    if (accessToken) {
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
    departmentList,
    roleList,
    companyList,
    fetchDepartmentList,
    fetchRoleListData,
    fetchCompanyList,
  ]);
  const handleAdvancedSearch = async (params) => {
    setSearchTerm("");
    setSelectedOptionSearch(optionSearch[0]);
    const formData = {
      universityMajor: params.universityMajor || null,
      certificateMajor: params.certificateMajor || null,
      certificateRank: params.certificateRank || null,
      projectRole: params.projectRole || null,
      projectType: params.projectType || null,
      constructionLevel: params.constructionLevel || null,
      certificateIsActive: params.certificateIsActive ?? null,
      tagIds: params.tagIds.length > 0 ? params.tagIds : null,
      minYearsOfExperience: params.minYearsOfExperience || null,
      companyIds: params.companyIds.length > 0 ? params.companyIds : null,
      skillIds: params.skillIds.length > 0 ? params.skillIds : null,
      page: 0,
      size: itemsPerPage,
      sortBy: "username",
      sortDir: "asc",
    };
    setCurrentPage(1);
    setAdvancedSearchParams(formData);
    try {
      const res = await axios.post(
        `${API_BACK}/users/advance-search`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      setEmployeeList(
        (res.data.data.data || []).map((e) => ({
          ...e,
          fullName: e.fullName || "",
          email: e.email || "",
          // ...
        }))
      );
      setTotalPages(res.data.data.totalPages);
    } catch (error) {
      console.error("Lỗi khi tìm kiếm nâng cao:", error);
    }
  };
  const fetchEmployeeList = async () => {
    try {
      if (Object.keys(advancedSearchParams).length > 0) {
        const res = await axios.post(
          `${API_BACK}/users/advance-search`,
          {
            ...advancedSearchParams,
            page: currentPage - 1,
            size: itemsPerPage,
          },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
        setEmployeeList(
          (res.data.data.data || []).map((e) => ({
            ...e,
            fullName: e.fullName || "",
            email: e.email || "",
            // ...
          }))
        );
        setTotalPages(res.data.data.totalPages);
      } else {
        const res = await axios.get(`${API_BACK}/users/list`, {
          params: {
            searchTerm: searchTerm.trim(),
            roleId: paramSearch.roleId || null,
            departmentId: paramSearch.departmentId || null,
            companyId: paramSearch.companyId || null,
            searchBy: selectedOptionSearch.value,
            size: itemsPerPage,
            page: currentPage - 1,
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        setEmployeeList(
          (res.data.data.data || []).map((e) => ({
            ...e,
            fullName: e.fullName || "",
            email: e.email || "",
            // ...
          }))
        );
        setTotalPages(res.data.data.totalPages);
      }
    } catch (err) {
      console.error("Lỗi khi gọi danh sách nhân sự:", err);
    }
  };
  useEffect(() => {
    fetchSearchOption();
  }, []);
  const fetchSearchOption = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_BACK}/users/search-options`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = response.data.data;

      setSearchOptionsAll({
        allMajors: data.allMajors.map((item) => ({ label: item, value: item })),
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
      setIsLoadingOptions(false);
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching search options:", error);
      setIsLoadingOptions(false);
      setIsLoading(false);
    }
  };
  const handleSort = (key) => {
    if (sortBy === key) {
      // Nếu đang sắp xếp theo cột này, đảo ngược hướng
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      // Nếu sắp xếp theo cột mới, đặt cột và hướng mặc định
      setSortBy(key);
      setSortDir("asc");
    }
  };

  useEffect(() => {
    fetchEmployeeList();
  }, [selectedOptionSearch, currentPage, accessToken, advancedSearchParams]);
  const filteredEmployees = employeesList.filter((employee) => {
    if (!searchTerm) {
      return true;
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return (
      employee.fullName &&
      employee.fullName.toLowerCase().includes(lowerCaseSearchTerm)
    );
  });

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const exportToExcel = (e) => {
    e.preventDefault();
    const data = filteredEmployees.map((employee, index) => ({
      STT: index + 1,
      "Tên nhân sự": employee.fullName,
      Email: employee.email,
      "Số điện thoại": employee.phone || "N/A",
      "Trạng thái": employee.status || "Đang hoạt động",
      "Vai trò": employee.roleName,
      "Bộ phận": employee.departmentName,
      "Công ty": employee.companyName || "Chưa có",
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Danh sách nhân sự");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const file = new Blob([excelBuffer], { type: "application/octet-stream" });
    saveAs(file, "danh_sach_nhan_su.xlsx");
  };

  const headers = [
    {
      key: "stt",
      label: "STT",
      sortable: false,
      width: "5%",
      minWidth: "30px",
    },
    {
      key: "fullName",
      label: "Tên",
      sortable: true,
      width: "15%",
      minWidth: "150px",
    },
    {
      key: "email",
      label: "Email",
      sortable: true,
      width: "10%",
      minWidth: "150px",
    },
    {
      key: "status",
      label: "Trạng thái",
      sortable: true,
      width: "10%",
      minWidth: "150px",
    },
    {
      key: "roles",
      label: "Vai trò",
      sortable: false,
      width: "10%",
      minWidth: "100px",
    },
    {
      key: "company",
      label: "Công ty",
      sortable: false,
      width: "30%",
      minWidth: "300px",
    },
    {
      key: "department",
      label: "Bộ phận",
      sortable: false,
      width: "10%",
      minWidth: "150px",
    },
    {
      key: "actions",
      label: "Hành động",
      sortable: false,
      width: "10%",
      minWidth: "200px",
      align: "center",
    },
  ];
  const handleSelectParam = (param, value) => {
    setParamSearch((prev) => ({ ...prev, [param]: value }));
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
  if (!currentPermission?.USER?.canView) {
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
        <div className="base-actions" style={{ flexDirection: "column" }}>
          {/* <button
            className="btn btn-primary"
            style={{ marginRight: "0px" }}
            onClick={exportToExcel}
          >
            <FontAwesomeIcon icon="file-export" />
            <span>Xuất file</span>
          </button> */}

          <div className="filter-controls" style={{ marginBottom: "10px" }}>
            <select
              value={paramSearch?.roleId}
              onChange={(e) => {
                setAdvancedSearchParams({});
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
                setAdvancedSearchParams({});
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
                setAdvancedSearchParams({});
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
            <select
              style={{ marginBottom: "0px", alignItems: "center" }}
              value={selectedOptionSearch?.value || ""}
              onChange={(e) => {
                setAdvancedSearchParams({});
                const selectedValue = e.target.value;
                const selected = optionSearch.find(
                  (option) => option.value === selectedValue
                );
                setSelectedOptionSearch(selected);
              }}
            >
              {optionSearch.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {Object.keys(advancedSearchParams).length === 0 ? (
              <button
                className="btn-icon"
                style={{
                  backgroundColor: "white",
                  border: "1px #4d94ff solid",
                  color: "#4d94ff",
                  width: "50px",
                }}
                title="Tìm kiếm nâng cao sẽ xóa những bộ lọc hiện tại"
                onClick={() => setModalAdvancedSearch(!modalAdvancedSearch)}
              >
                <FontAwesomeIcon icon={faSlidersH} />
              </button>
            ) : (
              <>
                <button
                  className="btn-icon"
                  style={{
                    backgroundColor: "#2f43f5",
                    border: "1px #2f43f5 solid",
                    color: "white",
                  }}
                  onClick={() => setModalAdvancedSearch(!modalAdvancedSearch)}
                >
                  <FontAwesomeIcon icon={faSlidersH} />
                </button>
                <button
                  className="btn-icon"
                  style={{
                    backgroundColor: "red",
                  }}
                  onClick={() => {
                    setModalAdvancedSearch(!modalAdvancedSearch);
                    setAdvancedSearchParams({});
                  }}
                >
                  <FontAwesomeIcon icon={faXmark} /> Hủy tìm
                </button>
              </>
            )}
          </div>
          <div>
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Nội dung tìm kiếm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    fetchEmployeeList();
                    setCurrentPage(1);
                  }
                }}
              />
              <button
                className="btn btn-primary"
                style={{ width: "50px", height: "40px", marginRight: "0px" }}
                onClick={() => {
                  fetchEmployeeList();
                  setCurrentPage(1);
                }}
              >
                <FontAwesomeIcon icon={faSearch} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div style={{ zIndex: 998, position: "relative" }}>
        {modalAdvancedSearch && (
          <ModalAdvancedSearch
            searchOptionsAll={searchOptionsAll}
            isLoadingOptions={isLoadingOptions}
            onclose={() => {
              setModalAdvancedSearch(false);
            }}
            advancedSearchParams={advancedSearchParams}
            onSearch={handleAdvancedSearch}
            skillList={skillList}
            companyList={companyList}
            tagList={tagList}
            accessToken={accessToken}
            API_BACK={API_BACK}
          />
        )}
      </div>
      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  style={{
                    width: header.width,
                    textAlign: header.align,
                    minWidth: header.minWidth || "left",
                  }}
                  className={header.sortable ? "sortable-header" : ""}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentEmployees.length > 0 ? (
              currentEmployees.map((u, index) => (
                <tr key={u.userId} className="employees-row">
                  <td data-label="STT">{indexOfFirst + index + 1}</td>
                  <td data-label="Tên">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {u.avatarUrl && (
                        <img
                          src={u.avatarUrl}
                          alt="Avatar"
                          className="base-avatar"
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            marginRight: "10px",
                          }}
                        />
                      )}
                      {u.fullName || "Chưa có"}
                    </div>
                  </td>
                  <td data-label="Email">
                    <div style={{ whiteSpace: "nowrap" }}>{u.email}</div>
                  </td>
                  {/* <td data-label="SDT">{u.phone || "N/A"}</td> */}
                  <td data-label="Trạng thái">
                    <span className="status-badge active">Đang hoạt động</span>
                  </td>
                  <td className="description-cell" data-label="Vai trò">
                    {u.roleName}
                  </td>
                  <td data-label="Công ty" style={{ whiteSpace: "wrap" }}>
                    {u.companyName || "Chưa có"}
                  </td>
                  <td data-label="Bộ phận">{u.departmentName || "Chưa có"}</td>
                  <td data-label="Hành động" style={{ textAlign: "center" }}>
                    {currentPermission?.USER?.canView && (
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          navigate(`/manage/user/profile/${u.userId}`);
                        }}
                      >
                        <FontAwesomeIcon icon={faEye} /> Xem
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="no-results">
                  Không tìm thấy nhân sự phù hợp.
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
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>

          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            const isActive = currentPage === page;
            return (
              <button
                key={page}
                className={`btn-pagination ${isActive ? "active" : ""}`}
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
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}
    </div>
  );
}
