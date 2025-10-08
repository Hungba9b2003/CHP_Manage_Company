import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faSearch,
  faEye,
  faTrash,
  faAngleLeft,
  faAngleRight,
  faEdit,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { useParams } from "react-router-dom";
import "../../../Styles/Project/Project.css";
import "../../../Styles/Admin/Permission.css"; // CSS dùng chung
import MultiUserSearch from "../../User/MultiUserSearch";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";

// Define the role mapping based on your ProjectRoleEnum
const roleDisplayMap = {
  0: "Giám đốc dự án",
  1: "Trưởng nhóm",
  2: "Thành viên",
};

// Define role options for the dropdown with both integer value and display label
const roleOptionsForDropdown = [
  { value: 0, label: "Giám đốc dự án" },
  { value: 1, label: "Trưởng nhóm" },
  { value: 2, label: "Thành viên" },
];

const ProjectMembers = () => {
  const { projectId } = useParams();
  const { API_BACK, accessToken, userInfor, currentPermission } =
    useContext(AppContext);
  const navigate = useNavigate();

  const [projectMembers, setProjectMembers] = useState([]);
  const [showMultiUserModal, setShowMultiUserModal] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalPersonnel, setTotalPersonnel] = useState(0);

  // TRẠNG THÁI MỚI CHO CHẾ ĐỘ CHỈNH SỬA VAI TRÒ
  const [editingUserId, setEditingUserId] = useState(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [originalRole, setOriginalRole] = useState("");

  const handleSearchClick = () => {
    setPage(0);
    setActiveSearchTerm(searchTerm.trim());
  };

  const currentUserProjectRole = projectMembers.find(
    (member) => member.userId === userInfor?.userId
  )?.role;

  const fetchProjectPersonnel = async () => {
    if (!projectId || !accessToken) return;
    try {
      const response = await axios.get(
        `${API_BACK}/projects/${projectId}/permissions`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: {
            searchName: activeSearchTerm,
            page,
            size,
          },
        }
      );

      if (response.data.success) {
        const responseData = response.data.data;
        const membersList = responseData.data?.[0]?.permissions || [];
        setProjectMembers(membersList);
        setTotalPages(responseData.totalPages || 0);
        setTotalPersonnel(responseData.totalItems || 0);
      }
    } catch (error) {
      console.error("Lỗi khi tải nhân sự dự án:", error);
      const errorMessage =
        error.response?.data?.message || "Lỗi khi tải nhân sự dự án.";
      toast.error(errorMessage);
      setProjectMembers([]);
      setTotalPersonnel(0);
      setTotalPages(0);
    }
  };

  useEffect(() => {
    fetchProjectPersonnel();
  }, [projectId, accessToken, API_BACK, activeSearchTerm, page, size]);

  const canManageMembers = [0].includes(parseInt(currentUserProjectRole, 10));

  const handleConfirmMembers = async (payload) => {
    try {
      await Promise.all(
        payload.map((assignment) =>
          axios.post(
            `${API_BACK}/projects/${projectId}/assign-employee`,
            assignment,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          )
        )
      );
      toast.success("Thêm nhân sự vào dự án thành công!");
      setShowMultiUserModal(false);
      fetchProjectPersonnel();
      if (searchTerm) {
        setSearchTerm("");
      }
      if (activeSearchTerm) {
        setActiveSearchTerm("");
      } else {
        setActiveSearchTerm(" ");
        setTimeout(() => setActiveSearchTerm(""), 50);
      }
    } catch (error) {
      console.error("Lỗi khi thêm nhân sự vào dự án:", error);
      const errorMessage =
        error.response?.data?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";
      toast.error(`Thêm nhân sự thất bại: ${errorMessage}`);
    }
  };

  const handleAddPersonnel = () => setShowMultiUserModal(true);

  const handlePageChange = (newPage) => {
    if (newPage >= 0 && newPage < totalPages) {
      setPage(newPage);
    }
  };

  const handleViewUserDetail = (userId) => {
    window.open(`/manage/user/profile/${userId}`, "_blank");
  };

  const handleRemovePermission = async (person) => {
    const managerRoles = [0];
    const isManager = managerRoles.includes(person.role);

    if (isManager) {
      const remainingManagers = projectMembers.filter(
        (member) =>
          member.userId !== person.userId && managerRoles.includes(member.role)
      ).length;

      if (remainingManagers === 0) {
        toast.error("Không thể xóa người quản lý cuối cùng của dự án.");
        return;
      }
    }

    if (
      window.confirm(
        `Bạn có chắc muốn gỡ nhân sự "${person.userName}" khỏi dự án?`
      )
    ) {
      try {
        await axios.delete(
          `${API_BACK}/projects/${projectId}/remove-employee/${person.userId}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        toast.success(
          `Đã gỡ nhân sự "${person.userName}" khỏi dự án thành công!`
        );
        fetchProjectPersonnel();
      } catch (error) {
        const errorMessage =
          error.response?.data?.message || "Lỗi khi gỡ nhân sự.";
        toast.error(errorMessage);
      }
    }
  };

  const handleEditRole = (person) => {
    const managerRoles = [0, 1];
    const hasManager = projectMembers.some((member) =>
      managerRoles.includes(parseInt(member.role, 10))
    );

    if (!hasManager) {
      toast.error(
        "Dự án phải có ít nhất một quản lý để có thể chỉnh sửa vai trò."
      );
      return;
    }

    if (editingUserId === person.userId) {
      setEditingUserId(null);
    } else {
      setEditingUserId(person.userId);
      const roleAsNumber = parseInt(person.role, 10);
      setSelectedRole(roleAsNumber);
      setOriginalRole(roleAsNumber);
    }
  };

  const handleSaveRole = async (userId, newRole) => {
    if (newRole === originalRole) {
      toast.info("Không có thay đổi nào để lưu.");
      setEditingUserId(null);
      setSelectedRole("");
      return;
    } // Cập nhật: Chỉ kiểm tra vai trò Giám đốc dự án (role 0)

    const projectDirectorRole = [0];
    const wasProjectDirector = projectDirectorRole.includes(originalRole);
    const isNowDifferentRole = newRole !== 0; // Nếu người này là giám đốc cũ và đang bị đổi sang vai trò khác

    if (wasProjectDirector && isNowDifferentRole) {
      // Đếm số giám đốc còn lại sau khi thay đổi
      const remainingProjectDirectors = projectMembers.filter(
        (member) =>
          member.userId !== userId &&
          projectDirectorRole.includes(parseInt(member.role, 10))
      ).length;

      if (remainingProjectDirectors === 0) {
        toast.error(
          "Không thể thay đổi vai trò của người giám đốc dự án cuối cùng."
        );
        setEditingUserId(null);
        setSelectedRole("");
        return;
      }
    }

    if (window.confirm("Bạn có chắc chắn muốn cập nhật vai trò không?")) {
      try {
        const payload = { roleUpdate: newRole };
        await axios.put(
          `${API_BACK}/projects/${projectId}/roleUpdate/${userId}`,
          null,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            params: payload,
          }
        );
        toast.success("Cập nhật vai trò thành công!");
        setEditingUserId(null);
        setSelectedRole("");
        fetchProjectPersonnel();
      } catch (error) {
        const errorMessage =
          error.response?.data?.message || "Lỗi khi cập nhật vai trò.";
        toast.error(`Cập nhật vai trò thất bại: ${errorMessage}`);
      }
    } else {
      setEditingUserId(null);
      setSelectedRole("");
    }
  };

  return (
    <div className="base-container" style={{ zIndex: 998 }}>
      <div
        className="permission-header"
        style={{ flexDirection: "column", alignItems: "flex-start" }}
      >
        <div className="base-actions" style={{ marginBottom: "20px" }}>
          {canManageMembers && (
            <button className="btn btn-primary" onClick={handleAddPersonnel}>
              <FontAwesomeIcon icon={faPlus} /> Thêm nhân sự
            </button>
          )}
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm theo tên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearchClick();
                }
              }}
            />
            <button
              className="btn btn-primary"
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={handleSearchClick}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th style={{ minWidth: "50px" }}>STT</th>
              <th style={{ minWidth: "150px" }}>Tên nhân sự</th>
              <th style={{ minWidth: "100px" }}>Vai trò</th>
              <th style={{ textAlign: "center", minWidth: "300px" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {projectMembers.length > 0 ? (
              projectMembers.map((p, index) => (
                <tr key={p.userId || index}>
                  <td>{page * size + index + 1}</td>
                  <td>
                    <div className="user-info-display">
                      <img
                        src={p.avatarUrl}
                        alt={p.userName}
                        className="user-avatar-in-table"
                      />
                      <span>{p.userName}</span>
                    </div>
                  </td>
                  <td className="role-cell">
                    {editingUserId === p.userId ? (
                      <select
                        value={selectedRole}
                        onChange={(e) =>
                          setSelectedRole(parseInt(e.target.value))
                        }
                        onBlur={() => handleSaveRole(p.userId, selectedRole)}
                        autoFocus
                        className="role-select-dropdown"
                      >
                        {roleOptionsForDropdown.map((roleOpt) => (
                          <option key={roleOpt.value} value={roleOpt.value}>
                            {roleOpt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className="role-tag"
                        style={{
                          backgroundColor: (() => {
                            const roleColors = {
                              0: "#2c3e50",
                              1: "#3498db",
                              2: "#16a085",
                            };
                            return roleColors.hasOwnProperty(p.role)
                              ? roleColors?.[p.role]
                              : "#bdc3c7";
                          })(),
                          color: "white",
                          padding: "0.2em 0.5em",
                          borderRadius: "5px",
                        }}
                      >
                        {roleDisplayMap[p.role] || "Không xác định"}
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {currentPermission?.USER?.canView && (
                        <button
                          className="btn btn-primary"
                          title="Xem chi tiết nhân sự"
                          onClick={() => handleViewUserDetail(p.userId)}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {canManageMembers && (
                        <>
                          <button
                            className="btn btn-secondary"
                            title="Sửa vai trò"
                            onClick={() => handleEditRole(p)}
                          >
                            <FontAwesomeIcon icon={faEdit} /> Sửa vai trò
                          </button>
                          {userInfor?.userId !== p.userId && (
                            <button
                              className="btn btn-danger"
                              title="Gỡ khỏi dự án"
                              onClick={() => handleRemovePermission(p)}
                            >
                              <FontAwesomeIcon icon={faTrash} /> Xóa
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="4"
                  style={{ textAlign: "center", padding: "20px" }}
                >
                  Không tìm thấy nhân sự nào.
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
            disabled={page === 0}
            onClick={() => handlePageChange(page - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              className={`btn-pagination ${page === i ? "active" : ""}`}
              onClick={() => handlePageChange(i)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="btn-pagination"
            disabled={page >= totalPages - 1}
            onClick={() => handlePageChange(page + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}

      <MultiUserSearch
        show={showMultiUserModal}
        onClose={() => setShowMultiUserModal(false)}
        onConfirm={handleConfirmMembers}
        selectedUsers={projectMembers}
        accessToken={accessToken}
        API_BACK={API_BACK}
      />
    </div>
  );
};

export default ProjectMembers;
