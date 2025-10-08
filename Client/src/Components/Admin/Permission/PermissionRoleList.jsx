import React, { useState, useEffect, useContext, useMemo } from "react";
import "./../../../Styles/Admin/Permission.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTimes,
  faTrash,
  faUndo,
  faSearch,
  faHistory,
} from "@fortawesome/free-solid-svg-icons";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";
import PermissionTable from "./ModalPermissionRoleDetail";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import PermissionRoleHistory from "./PermissionRoleHistory";
import { toast } from "react-toastify";

export default function PermissionRole() {
  const [searchTerm, setSearchTerm] = useState("");
  const [modalOpenDetail, setModalOpenDetail] = useState(false);
  const [modalOpenHistory, setModalOpenHistory] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [rolesList, setRolesList] = useState([]);
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newRole, setNewRole] = useState({ name: "", description: "" });
  const [columnSizing, setColumnSizing] = useState({});
  const [permissionRoles, setPermissionRoles] = useState({});
  const [auditLog, setAuditLog] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [displaySearchTerm, setDisplaySearchTerm] = useState("");

  useEffect(() => {
    if (!currentPermission) return;
    if (!currentPermission.ROLE || !currentPermission.AUDIT_LOG) {
      return;
    }
    setPermissionRoles(currentPermission.ROLE);
    setAuditLog(currentPermission.AUDIT_LOG);
  }, [currentPermission]);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchPermissions = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_BACK}/authz/roles/all`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const sortedData = [...response.data.data].sort((a, b) => {
        if (a.isDeleted === b.isDeleted) return 0;
        return a.isDeleted ? 1 : -1;
      });
      setRolesList(sortedData);
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      setIsLoading(false);
    }
  };
  useEffect(() => {
    fetchPermissions();
  }, [API_BACK, accessToken]);

  const columns = useMemo(
    () => [
      {
        id: "stt",
        header: "STT",
        size: 60,
        enableResizing: false,
        cell: (info) => info.row.index + 1,
      },
      {
        accessorKey: "name",
        header: "Vai trò",
        size: 200,
        minSize: 150,
      },
      {
        accessorKey: "description",
        header: "Mô tả",
        size: 450,
        minSize: 450,
      },
      {
        accessorKey: "createdAt",
        header: "Ngày tạo",
        size: 150,
        minSize: 120,
        cell: (info) => {
          const createdAt = info.getValue();
          if (!Array.isArray(createdAt) || createdAt.length < 3) return "";
          return `${createdAt[0]}-${String(createdAt[1]).padStart(
            2,
            "0"
          )}-${String(createdAt[2]).padStart(2, "0")}`;
        },
      },
      {
        id: "actions",
        header: "Hoạt động",
        size: 310,
        minSize: 310,
        enableResizing: false,
        cell: ({ row }) => {
          const role = row.original;
          return (
            <div style={{ textAlign: "center" }}>
              {!role.isDeleted ? (
                <>
                  {permissionRoles?.canView && (
                    <button
                      className="btn btn-primary"
                      onClick={() => handleViewDetail(role)}
                      title={`Xem chi tiết vai trò`}
                    >
                      <FontAwesomeIcon icon={faEye} /> Xem
                    </button>
                  )}
                  {auditLog?.canView && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => handleViewHistory(role)}
                      title={`Xem lịch sử của vai trò`}
                    >
                      <FontAwesomeIcon icon={faHistory} /> Lịch sử
                    </button>
                  )}
                  {permissionRoles.canDelete && (
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDeleteRole(role)}
                      title={`Xóa vai trò`}
                    >
                      <FontAwesomeIcon icon={faTrash} /> Xóa
                    </button>
                  )}
                </>
              ) : (
                <>
                  {" "}
                  {auditLog?.canView && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => handleViewHistory(role)}
                      title={`Xem lịch sử của vai trò`}
                    >
                      <FontAwesomeIcon icon={faEye} /> Lịch sử
                    </button>
                  )}
                  {auditLog.canUpdate && (
                    <button
                      className="btn btn-restore"
                      onClick={() => handleRestoreRole(role)}
                      title={`Phục hồi vai trò`}
                      style={{ color: "green", marginLeft: "10px" }}
                    >
                      <FontAwesomeIcon icon={faUndo} /> Khôi phục
                    </button>
                  )}
                </>
              )}
            </div>
          );
        },
      },
    ],
    [permissionRoles, auditLog]
  );

  // Hàm xử lý khi người dùng nhấn nút tìm kiếm hoặc Enter
  const handleSearch = () => {
    setSearchTerm(displaySearchTerm);
    setCurrentPage(1);
  };

  const filteredRoles = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return rolesList;
    return rolesList.filter(
      (role) =>
        (role.name && role.name.toLowerCase().includes(term)) ||
        (role.description && role.description.toLowerCase().includes(term))
    );
  }, [rolesList, searchTerm]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRoles.length / itemsPerPage)
  );
  const paginatedRoles = useMemo(() => {
    return filteredRoles.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredRoles, currentPage, itemsPerPage]);

  const table = useReactTable({
    data: paginatedRoles,
    columns,
    getCoreRowModel: getCoreRowModel(),
    columnResizeMode: "onChange",
    state: {
      columnSizing,
    },
    onColumnSizingChange: setColumnSizing,
  });

  // --- Handler functions (handleViewDetail, etc.) remain unchanged ---
  const handleViewDetail = (role) => {
    setSelectedRole(role);
    setModalOpenDetail(true);
  };

  const handleViewHistory = (role) => {
    setSelectedRole(role);
    setModalOpenHistory(true);
  };

  const closeModalDetail = () => {
    setModalOpenDetail(false);
    setSelectedRole(null);
  };

  const closeModalHistory = () => {
    setModalOpenHistory(false);
    setSelectedRole(null);
  };

  const handleRestoreRole = async (role) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn phục hồi vai trò "${role.name}" không?`
    );
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BACK}/authz/roles/${role.id}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      toast.success("Phục hồi vai trò thành công!");
      fetchPermissions();
    } catch (err) {
      console.error("Lỗi khi phục hồi vai trò:", err);
      toast.error("Phục hồi thất bại!");
    }
  };

  const handleDeleteRole = async (role) => {
    const isConfirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa vai trò "${role.name}" không?`
    );
    if (!isConfirmed) return;

    try {
      await axios.delete(`${API_BACK}/authz/roles/${role.id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      toast.success("Xóa vai trò thành công!");
      fetchPermissions();
    } catch (error) {
      console.error("Lỗi khi xóa vai trò:", error);
      toast.error(
        "Xóa vai trò thất bại." + (error.response?.data?.message || "")
      );
    }
  };

  if (currentPermission === null || isLoading) {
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
          {permissionRoles.canCreate && (
            <button
              className="btn btn-primary"
              onClick={() => setCreateModalOpen(true)}
            >
              + Tạo vai trò
            </button>
          )}
          {/* Sửa đổi ở đây */}
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm kiếm theo tên vai trò, mô tả"
              value={displaySearchTerm}
              onChange={(e) => setDisplaySearchTerm(e.target.value)}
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

      <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
        <table className="table-custom" style={{ width: "100%" }}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isInitialState = Object.keys(columnSizing).length === 0;

                  return (
                    <th
                      key={header.id}
                      style={{
                        minWidth: header.column.columnDef.minSize,
                        width:
                          isInitialState && header.column.id === "description"
                            ? undefined
                            : header.getSize(),
                      }}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                      {header.column.getCanResize() && (
                        <>
                          <div
                            onMouseDown={header.getResizeHandler()}
                            onTouchStart={header.getResizeHandler()}
                            className={`resizer ${
                              header.column.getIsResizing() ? "isResizing" : ""
                            }`}
                          />
                          <div
                            className={`resizerBar ${
                              header.column.getIsResizing() ? "isResizing" : ""
                            }`}
                          ></div>
                        </>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`base-row ${
                  row.original && row.original.isDeleted ? "deleted" : ""
                }`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    style={{
                      width:
                        cell.column.id === "description"
                          ? undefined
                          : cell.column.getSize(),
                    }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="employees-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            &lt;
          </button>
          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            const isActive = currentPage === page;
            return (
              <button
                key={page}
                className={`btn-pagination ${isActive ? "active" : ""}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            );
          })}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            &gt;
          </button>
        </div>
      )}
      {/* --- Modals remain unchanged --- */}
      {modalOpenDetail && (
        <PermissionTable
          role={selectedRole}
          onclose={closeModalDetail}
          onsave={fetchPermissions}
        />
      )}
      {modalOpenHistory && (
        <PermissionRoleHistory
          role={selectedRole}
          onClose={closeModalHistory}
        />
      )}
      {createModalOpen && (
        <div className="modal-overlay">
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "500px", width: "90%" }}
          >
            <button
              className="modal-close-btn"
              onClick={() => {
                setCreateModalOpen(false);
                setNewRole({ name: "", description: "" });
              }}
              title="Đóng"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <h2>Tạo vai trò mới</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await axios.post(
                    `${API_BACK}/authz/roles`,
                    newRole,
                    {
                      headers: {
                        Authorization: `Bearer ${accessToken}`,
                      },
                    }
                  );
                  fetchPermissions();
                  setCreateModalOpen(false);
                  setNewRole({ name: "", description: "" });
                  toast.success("Tạo vai trò thành công!");
                } catch (err) {
                  console.error("Lỗi khi tạo vai trò:", err);
                  toast.error("Vai trò trung đã tồn tại hoặc có lỗi xảy ra!");
                }
              }}
              className="create-role-form"
            >
              <div className="form-group">
                <label>Tên vai trò</label>
                <textarea
                  placeholder="Nhập tên vai trò"
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  rows={1}
                  style={{
                    overflow: "auto",
                    resize: "none",
                  }}
                  value={newRole.name}
                  onChange={(e) =>
                    setNewRole({ ...newRole, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  style={{
                    overflow: "auto",
                    resize: "none",
                  }}
                  placeholder="Nhập mô tả vai trò"
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                  rows={3}
                  value={newRole.description}
                  onChange={(e) =>
                    setNewRole({ ...newRole, description: e.target.value })
                  }
                  required
                ></textarea>
              </div>
              <button
                type="submit"
                style={{ marginRight: "0px" }}
                className="btn btn-primary"
              >
                Tạo
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
