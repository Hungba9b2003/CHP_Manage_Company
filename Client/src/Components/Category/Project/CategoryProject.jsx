import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faTrash,
  faAngleLeft,
  faAngleRight,
  faSortUp,
  faSortDown,
  faEye,
} from "@fortawesome/free-solid-svg-icons";

// Đổi tên import
import ModalAddCategoryProject from "./ModalAddCategoryProject";
import ModalCategoryProjectDetail from "./ModalCategoryProjectDetail";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";

// Đổi tên component
const CategoryProject = () => {
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  const initialFilters = {
    searchTerm: "",
    sortBy: "projectName", // Sắp xếp theo tên dự án
    sortDir: "asc",
  };

  const [filters, setFilters] = useState(initialFilters);
  const [inputValue, setInputValue] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // New function to handle the search action
  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, searchTerm: inputValue }));
    setCurrentPage(1);
  };

  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        search: filters.searchTerm || undefined,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        page: currentPage - 1,
        size: pageSize,
      };
      // Đổi endpoint API
      const res = await axios.get(`${API_BACK}/project-categories`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params,
      });

      if (res.data.success) {
        setCategories(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
      } else {
        toast.error(res.data.message || "Lỗi khi tải dữ liệu.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể tải danh sách.");
    } finally {
      setLoading(false);
    }
  };

  // Replace the debounce useEffect
  useEffect(() => {
    if (accessToken) {
      fetchCategories();
    }
  }, [accessToken, filters, currentPage]);

  const toggleSort = (field) => {
    const newSortDir =
      filters.sortBy === field && filters.sortDir === "asc" ? "desc" : "asc";
    setFilters((prev) => ({ ...prev, sortBy: field, sortDir: newSortDir }));
    setCurrentPage(1);
  };

  const renderSortIcon = (field) => {
    if (filters.sortBy === field) {
      return filters.sortDir === "asc" ? (
        <FontAwesomeIcon icon={faSortUp} />
      ) : (
        <FontAwesomeIcon icon={faSortDown} />
      );
    }
    return <FontAwesomeIcon icon={faSortUp} style={{ opacity: 0.3 }} />;
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa danh mục dự án này?")) {
      try {
        // Đổi endpoint API
        await axios.delete(`${API_BACK}/project-categories/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        toast.success("Xóa danh mục dự án thành công!");
        fetchCategories();
      } catch (err) {
        toast.error(err.response?.data?.message || "Có lỗi xảy ra khi xóa.");
      }
    }
  };

  if (loading && categories.length === 0)
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  if (error) return <div className="error-message">{error}</div>;

  // Đổi quyền truy cập
  const canCreate = currentPermission?.PROJECT_CATEGORY?.canCreate;
  const canView = currentPermission?.PROJECT_CATEGORY?.canView;
  const canEdit = currentPermission?.PROJECT_CATEGORY?.canUpdate;
  const canDelete = currentPermission?.PROJECT_CATEGORY?.canDelete;

  if (!canView) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <h2 style={{ color: "red" }}>
            Bạn không có quyền truy cập vào trang này.
          </h2>
        </div>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div className="base-header">
        <div className="base-actions">
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm theo tên, loại dự án..."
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
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={handleSearch}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>
          {canCreate && (
            <button
              className="btn btn-primary"
              onClick={() => setAddModalOpen(true)}
            >
              + Tạo danh mục dự án
            </button>
          )}
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th style={{ minWidth: "50px" }}>STT</th>
              <th
                style={{ minWidth: "250px", cursor: "pointer" }}
                onClick={() => toggleSort("projectName")}
              >
                Tên dự án {renderSortIcon("projectName")}
              </th>
              <th style={{ minWidth: "200px" }}>Loại dự án</th>
              <th style={{ minWidth: "300px" }}>Mô tả</th>
              <th style={{ textAlign: "center", minWidth: "200px" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {categories.length > 0 ? (
              categories.map((category, index) => (
                <tr key={category.id}>
                  <td>{(currentPage - 1) * pageSize + index + 1}</td>
                  <td>{category.projectName}</td>
                  <td>{category.projectType || "—"}</td>
                  <td>{category.description || "—"}</td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {canView && (
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedCategoryId(category.id);
                            setDetailModalOpen(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {canDelete && (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteCategory(category.id)}
                        >
                          <FontAwesomeIcon icon={faTrash} /> Xóa
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: "center" }}>
                  Không có dữ liệu.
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
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i + 1}
              className={`btn-pagination ${
                currentPage === i + 1 ? "active" : ""
              }`}
              onClick={() => setCurrentPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}

      {addModalOpen && (
        <ModalAddCategoryProject
          show={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onCreate={() => {
            setAddModalOpen(false);
            fetchCategories();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}

      {detailModalOpen && (
        <ModalCategoryProjectDetail
          show={detailModalOpen}
          id={selectedCategoryId}
          onClose={() => setDetailModalOpen(false)}
          onSuccess={() => {
            setDetailModalOpen(false);
            fetchCategories();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          canEdit={canEdit}
        />
      )}
    </div>
  );
};

export default CategoryProject;
