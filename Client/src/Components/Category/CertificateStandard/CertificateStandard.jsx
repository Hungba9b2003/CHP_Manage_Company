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
import ModalAddCertificateTemplate from "./ModalAddCertificateStandard";
import ModalCertificateTemplateDetail from "./ModalCertificateStandardDetail";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";

const CertificateTemplateList = () => {
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;
  const [filters, setFilters] = useState({
    searchTerm: "",
    sortBy: "name",
    sortDir: "asc",
  });
  const [tempSearchTerm, setTempSearchTerm] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Function to handle the search action
  const handleSearch = () => {
    setCurrentPage(1);
    setFilters((prev) => ({ ...prev, searchTerm: tempSearchTerm }));
  };

  const fetchTemplates = async () => {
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
      const res = await axios.get(`${API_BACK}/certificate-standards`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params,
      });
      if (res.data.success) {
        setTemplates(res.data.data.data || []);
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

  // Remove the debounced useEffect and replace it with this useEffect that depends on filters
  useEffect(() => {
    if (accessToken) fetchTemplates();
  }, [accessToken, filters, currentPage]);

  const toggleSort = (field) => {
    const newSortDir =
      filters.sortBy === field && filters.sortDir === "asc" ? "desc" : "asc";
    setFilters((prev) => ({ ...prev, sortBy: field, sortDir: newSortDir }));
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

  const handleDeleteTemplate = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa chuẩn chứng chỉ này?")) {
      try {
        await axios.delete(`${API_BACK}/certificate-standards/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        toast.success("Xóa thành công!");
        fetchTemplates();
      } catch (err) {
        toast.error(err.response?.data?.message || "Có lỗi xảy ra khi xóa.");
      }
    }
  };

  if (loading && templates.length === 0)
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  if (error) return <div className="error-message">{error}</div>;

  const canCreate = currentPermission?.CERTIFICATE_STANDARD?.canCreate;
  const canView = currentPermission?.CERTIFICATE_STANDARD?.canView;
  const canEdit = currentPermission?.CERTIFICATE_STANDARD?.canUpdate;
  const canDelete = currentPermission?.CERTIFICATE_STANDARD?.canDelete;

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
          {/* Updated search bar */}
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm theo tên, tổ chức cấp..."
              value={tempSearchTerm}
              onChange={(e) => setTempSearchTerm(e.target.value)}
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
              + Tạo chuẩn mới
            </button>
          )}
        </div>
      </div>
      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th>STT</th>
              <th
                style={{ cursor: "pointer" }}
                onClick={() => toggleSort("name")}
              >
                Tên chuẩn {renderSortIcon("name")}
              </th>
              <th>Tổ chức cấp</th>
              <th>Loại</th>
              <th style={{ textAlign: "center" }}>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {templates.length > 0 ? (
              templates.map((template, index) => (
                <tr key={template.id}>
                  <td>{(currentPage - 1) * pageSize + index + 1}</td>
                  <td>{template.name}</td>
                  <td>{template.issuingOrganization || "—"}</td>
                  <td>{template.type || "—"}</td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {canView && (
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedTemplateId(template.id);
                            setDetailModalOpen(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {canDelete && (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteTemplate(template.id)}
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
        <ModalAddCertificateTemplate
          show={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onCreate={() => {
            setAddModalOpen(false);
            fetchTemplates();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
      {detailModalOpen && (
        <ModalCertificateTemplateDetail
          show={detailModalOpen}
          id={selectedTemplateId}
          onClose={() => setDetailModalOpen(false)}
          onSuccess={() => {
            fetchTemplates();
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
          canEdit={canEdit}
        />
      )}
    </div>
  );
};

export default CertificateTemplateList;
