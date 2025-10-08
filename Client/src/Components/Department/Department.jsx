import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import "./../../Styles/Department/Department.css"; // Import CSS styles
import ModalAddDepartment from "./ModalAddDepartment"; // Import modal component for adding departments
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { toast } from "react-toastify";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faTimes,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import ModalDepartmentDetail from "./ModalDepartmentDetail";
import UserSearchModal from "../UserSearch"; // Import user search modal
import MultiUserSearch from "../User/MultiUserSearch";

const DepartmentList = () => {
  const [departments, setDepartments] = useState([]);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [inputValue, setInputValue] = useState(""); // New state for input value
  const [modalAdd, setModalAdd] = useState(false);
  const {
    API_BACK,
    accessToken,
    handleZoomImage,
    currentPermission,
    userInforFull,
  } = useContext(AppContext);
  const [modalDetail, setModalDetail] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [modalHistory, setModalHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [modalSelectedUser, setModalSelectedUser] = useState(false);
  const [selectedDepartmentHead, setSelectedDepartmentHead] = useState(null);
  const [modalSelectUsers, setModalSelectUsers] = useState(false);
  const [selectedDepartmentUsers, setSelectedDepartmentUsers] = useState([]);

  const handleSearch = () => {
    setSearchTerm(inputValue);
  };

  const handleViewHistory = async (deptId) => {
    try {
      const res = await axios.get(`${API_BACK}/logs/departments/${deptId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.data.success) {
        setHistory(res.data.data); // response là array
        setModalHistory(true);
      } else {
        toast.error("Không lấy được lịch sử Bộ phận.");
      }
    } catch (error) {
      console.error("Lỗi khi gọi API lấy lịch sử:", error);
      toast.error("Lỗi khi gọi API lấy lịch sử." + error.response.data.message);
    }
  };
  const handleView = (dept) => {
    setSelectedId(dept.id);
    setModalDetail(true);
  };

  const fetchDepartments = async () => {
    try {
      const response = await axios.get(`${API_BACK}/departments`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.data.success) {
        setDepartments(response.data.data.departments);
        // Update filtered list after fetching
        const filtered = response.data.data.departments.filter(
          (dept) =>
            dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            dept.departmentCode.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredDepartments(filtered);
      } else {
        setError("Không lấy được dữ liệu Bộ phận.");
      }
    } catch (err) {
      setError("Có lỗi xảy ra khi gọi API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  // Local filtering based on searchTerm
  useEffect(() => {
    const filtered = departments.filter(
      (dept) =>
        dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dept.departmentCode.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredDepartments(filtered);
  }, [searchTerm, departments]);

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc muốn xóa Bộ phận này?")) {
      try {
        const res = await axios.delete(`${API_BACK}/departments/${id}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (res.data.success) {
          toast.success("Xóa Bộ phận thành công."); // Dùng toast cho thông báo thành công
          fetchDepartments(); // Cập nhật lại danh sách
        } else {
          toast.error("Xóa Bộ phận thất bại."); // Dùng toast cho thông báo thất bại
        }
      } catch (err) {
        console.error("Lỗi khi gọi API xóa:", err);
        const errorMessage =
          err.response?.data?.message || "Có lỗi xảy ra khi gọi API xóa.";
        toast.error(errorMessage); // Dùng toast cho thông báo lỗi từ API
      }
    }
  };

  if (loading)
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
  if (error) return <p>{error}</p>;
  return (
    <div>
      <UserSearchModal
        show={modalSelectedUser}
        onClose={() => setModalSelectedUser(false)}
        API_BACK={API_BACK}
        onSelectUser={(user) => {
          setSelectedDepartmentHead(user);
        }}
        accessToken={accessToken}
      />
      <MultiUserSearch
        show={modalSelectUsers}
        onClose={() => setModalSelectUsers(false)}
        onConfirm={(users) => setSelectedDepartmentUsers(users)}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      <ModalDepartmentDetail
        show={modalDetail}
        onClose={() => {
          setSelectedDepartmentHead(null);
          setModalDetail(false);
        }}
        currentPermission={currentPermission}
        departmentId={selectedId}
        API_BACK={API_BACK}
        accessToken={accessToken}
        onSuccess={fetchDepartments}
        selectedDepartmentHead={selectedDepartmentHead}
        setSelectedDepartmentHead={setSelectedDepartmentHead}
        handleZoomImage={handleZoomImage}
        openModalSelectedDepartmentHead={() => setModalSelectedUser(true)}
        openModalSelectUsersWithRoles={() => setModalSelectUsers(true)}
        selectedDepartmentUsers={selectedDepartmentUsers}
        setSelectedDepartmentUsers={setSelectedDepartmentUsers}
      />
      <ModalAddDepartment
        show={modalAdd}
        onClose={() => {
          setSelectedDepartmentHead(null);
          setModalAdd(false);
        }}
        onSuccess={fetchDepartments}
        API_BACK={API_BACK}
        accessToken={accessToken}
        handleZoomImage={handleZoomImage}
        selectedDepartmentHead={selectedDepartmentHead}
        setSelectedDepartmentHead={setSelectedDepartmentHead}
        openModalSelectedDepartmentHead={() => setModalSelectedUser(true)}
      />
      <div className="base-container">
        <div
          className="base-header"
          style={{ flexDirection: "column", alignItems: "flex-start" }}
        >
          <div style={{ display: "flex" }}>
            <h2 className="base-title">Danh sách bộ phận</h2>
          </div>
          <div className="base-actions">
            {currentPermission?.DEPARTMENT?.canCreate && (
              <button
                className="btn btn-primary"
                onClick={() => setModalAdd(true)}
              >
                + Tạo bộ phận
              </button>
            )}
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm kiếm bộ phận"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch();
                  }
                }}
              />
              <button
                className="btn btn-primary"
                onClick={handleSearch}
                style={{ width: "50px", height: "40px", marginRight: "0px" }}
              >
                <FontAwesomeIcon icon={faSearch} />
              </button>
            </div>
          </div>
        </div>
        <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
          <table className="table-custom">
            <thead>
              <tr>
                <th style={{ width: "5%", minWidth: "50px" }}>STT</th>
                <th style={{ width: "15%", minWidth: "100px" }}>Mã bộ phận</th>
                <th style={{ width: "30%", minWidth: "150px" }}>Tên bộ phận</th>
                <th style={{ width: "20%", minWidth: "200px" }}>
                  Giám đốc bộ phận
                </th>
                <th
                  style={{
                    width: "20%",
                    minWidth: "300px",
                    textAlign: "center",
                  }}
                >
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredDepartments.map((dept, index) => (
                <tr key={dept.id} className="department-row">
                  <td>{index + 1}</td>
                  <td>{dept.departmentCode}</td>
                  <td>{dept.name}</td>
                  {dept.departmentHead === null ? (
                    <td>Chưa có Giám đốc bộ phận</td>
                  ) : (
                    <td>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <img
                          src={dept.departmentHead.avatarUrl}
                          alt={dept.departmentHead.fullName}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleZoomImage(dept.departmentHead.avatarUrl);
                          }}
                          style={{
                            cursor: "zoom-in",
                            height: "30px",
                            width: "30px",
                            borderRadius: "50%",
                          }}
                          className="btn-select-avatar"
                        />
                        <span className="btn-select-name">
                          {dept.departmentHead.fullName}
                        </span>
                      </div>
                    </td>
                  )}
                  <td>
                    <div className="action-buttons">
                      {(currentPermission?.DEPARTMENT?.canView ||
                        userInforFull?.data?.organizationalRoles?.department
                          ?.id === dept.id) && (
                        <button
                          onClick={() => handleView(dept)}
                          className="btn btn-primary"
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {currentPermission?.AUDIT_LOG?.canView && (
                        <button
                          onClick={() => handleViewHistory(dept.id)}
                          className="btn btn-secondary"
                        >
                          <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                        </button>
                      )}
                      {currentPermission?.DEPARTMENT?.canDelete && (
                        <button
                          onClick={() => handleDelete(dept.id)}
                          className="btn btn-danger"
                        >
                          <FontAwesomeIcon icon={faTrash} /> Xóa
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {modalHistory && (
          <div className="modal-overlay">
            <div
              className="modal-content"
              style={{ maxWidth: "900px", width: "90%" }}
            >
              <button
                className="modal-close-btn"
                onClick={() => setModalHistory(false)}
                title="Đóng"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
              <h2>Lịch sử cập nhật</h2>
              <div className="modal-main-content">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th
                        className="sticky-col"
                        style={{
                          zIndex: 998,
                          width: "10%",
                          backgroundColor: "#e9ecef",
                        }}
                      >
                        Phiên bản
                      </th>
                      <th style={{ width: "10%" }}>Cập nhật bởi</th>
                      <th style={{ width: "10%" }}>Thời gian</th>
                      <th style={{ width: "5%" }}>Mã</th>
                      <th style={{ width: "12%" }}>Tên Bộ phận</th>
                      <th style={{ width: "10%", minWidth: "300px" }}>Mô tả</th>
                      <th style={{ width: "12%" }}>Ngày thành lập</th>
                    </tr>
                  </thead>
                  {!Array.isArray(history) || history.length === 0 ? (
                    <p>Không có lịch sử.</p>
                  ) : (
                    <tbody>
                      {history.map((entry, index) => (
                        <tr key={index}>
                          <td className="sticky-col">{index + 1}</td>
                          <td>{entry.updatedBy}</td>
                          <td>{new Date(entry.updatedAt).toLocaleString()}</td>
                          <td>{entry.departmentCode}</td>
                          <td>{entry.name}</td>
                          <td style={{ whiteSpace: "wrap" }}>
                            {entry.description}
                          </td>
                          <td>{entry.establishedDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  )}
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentList;
