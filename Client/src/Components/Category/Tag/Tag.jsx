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
import ModalAddCertificateTag from "./ModalAddTag";
import ModalCertificateTagDetail from "./ModalTagDetail";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";

// Đổi tên component
const Tag = () => {
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const [tags, setTags] = useState([]); // Đổi tên state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  const initialFilters = {
    searchTerm: "",
    sortBy: "name",
    sortDir: "asc",
  };

  const [filters, setFilters] = useState(initialFilters);
  const [inputValue, setInputValue] = useState("");
  const [selectedTagId, setSelectedTagId] = useState(null); // Đổi tên state
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // New function to handle the search action
  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, searchTerm: inputValue }));
    setCurrentPage(1);
  };

  const fetchTags = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        searchTerm: filters.searchTerm || undefined,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        page: currentPage - 1,
        size: pageSize,
      };
      // Đổi endpoint API
      const res = await axios.get(`${API_BACK}/certificate-tags`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params,
      });

      if (res.data.success) {
        setTags(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
      } else {
        toast.error(res.data.message || "Lỗi khi tải dữ liệu thẻ.");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Không thể tải danh sách thẻ."
      );
    } finally {
      setLoading(false);
    }
  };

  // Replace the debounce useEffect
  useEffect(() => {
    if (accessToken) {
      fetchTags();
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

  const handleDeleteTag = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa thẻ này?")) {
      try {
        await axios.delete(`${API_BACK}/certificate-tags/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        toast.success("Xóa thẻ thành công!");
        fetchTags();
      } catch (err) {
        toast.error(
          err.response?.data?.message + " hoặc tag đang được sử dụng" ||
            "Có lỗi xảy ra khi xóa thẻ."
        );
      }
    }
  };

  if (loading && tags.length === 0)
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  if (error) return <div className="error-message">{error}</div>;

  // Đổi quyền truy cập
  const canCreate = currentPermission?.CERTIFICATE_TAG?.canCreate;
  const canView = currentPermission?.CERTIFICATE_TAG?.canView;
  const canEdit = currentPermission?.CERTIFICATE_TAG?.canUpdate;
  const canDelete = currentPermission?.CERTIFICATE_TAG?.canDelete;

  if (!canView) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <h2 style={{ color: "red" }}>
            Bạn không có quyền truy cập trang này.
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
              placeholder="Tìm theo tên thẻ..."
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
              + Tạo thẻ mới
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
                onClick={() => toggleSort("name")}
              >
                Tên thẻ
              </th>
              <th style={{ minWidth: "400px" }}>Mô tả</th>
              <th style={{ textAlign: "center", minWidth: "200px" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {tags.length > 0 ? (
              tags.map((tag, index) => (
                <tr key={tag.id}>
                  <td>{(currentPage - 1) * pageSize + index + 1}</td>
                  <td>{tag.name}</td>
                  <td>{tag.description || "—"}</td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {canView && (
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedTagId(tag.id);
                            setDetailModalOpen(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {canDelete && (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteTag(tag.id)}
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
                <td colSpan="4" style={{ textAlign: "center" }}>
                  Không có dữ liệu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="notification-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1 || loading}
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            return (
              <button
                key={page}
                className={`btn-pagination ${
                  currentPage === page ? "active" : ""
                }`}
                onClick={() => setCurrentPage(page)}
                disabled={loading}
              >
                {page}
              </button>
            );
          })}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages || loading}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}
      {addModalOpen && (
        <ModalAddCertificateTag
          show={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onCreate={() => {
            setAddModalOpen(false);
            fetchTags();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}

      {detailModalOpen && (
        <ModalCertificateTagDetail
          show={detailModalOpen}
          id={selectedTagId}
          onClose={() => setDetailModalOpen(false)}
          onSuccess={() => {
            setDetailModalOpen(false);
            fetchTags();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          canEdit={canEdit}
        />
      )}
    </div>
  );
};

export default Tag;
