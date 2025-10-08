import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faSearch,
  faTrash,
  faClockRotateLeft,
  faAngleLeft,
  faAngleRight,
  faSortUp,
  faSortDown,
  faFilter,
  faTimesCircle, // Icon cho nút xóa
} from "@fortawesome/free-solid-svg-icons";
import ModalContractDetail from "./ModalContractDetail";
import ModalContractHistory from "./ModalContractHistory";
import { AppContext } from "../../Context/AppContext";

import ModalAddContract from "./ModalAddContract";
import { toast } from "react-toastify";

const AllCompanyContractList = () => {
  const {
    API_BACK,
    accessToken,
    companyList,
    currentPermission,
    fetchCompanyList,
  } = useContext(AppContext);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (!companyList || companyList.length === 0) {
      fetchCompanyList();
    }
  }, [companyList, fetchCompanyList]);

  const initialFilters = {
    userId: "",
    companyId: "",
    contractType: "",
    status: "",
    searchTerm: "",
    sortBy: "effectiveDate",
    sortDir: "desc",
  };

  const [filters, setFilters] = useState(initialFilters);
  const [tempFilters, setTempFilters] = useState(filters);

  const [selectedContractId, setSelectedContractId] = useState(null);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [modalHistory, setModalHistory] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const formatToDDMMYY = (dateArray) => {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3) {
      return "Không rõ";
    }

    const [year, month, day] = dateArray;
    const mm = String(month).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${dd}/${mm}/${year}`;
  };

  const fetchContracts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        userId: filters.userId || undefined,
        companyId: filters.companyId || undefined,
        contractType: filters.contractType || undefined,
        status: filters.status || undefined,
        searchTerm: filters.searchTerm || undefined,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        page: currentPage - 1,
        size: pageSize,
      };

      const res = await axios.get(`${API_BACK}/contract/search`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params,
      });

      if (res.data.success) {
        setContracts(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
      } else {
        toast.error(res.data.message || "Lỗi khi tải dữ liệu hợp đồng.");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Không thể tải danh sách hợp đồng."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) fetchContracts();
  }, [accessToken, filters, currentPage]);

  const handleTempFilterChange = (field, value) => {
    setTempFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyFilters = () => {
    setFilters(tempFilters);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setTempFilters(initialFilters);
    setFilters(initialFilters);
    setCurrentPage(1);
  };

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

  const handleDeleteContract = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa hợp đồng này?")) {
      try {
        const res = await axios.delete(`${API_BACK}/contract/delete/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.data.success) {
          toast.success("Xóa hợp đồng thành công!");
          fetchContracts();
        }
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Có lỗi xảy ra khi xóa hợp đồng."
        );
      }
    }
  };

  if (loading && contracts.length === 0)
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  if (error) return <div className="error-message">{error}</div>;

  const contractTypeOptions = [
    { value: "", label: "Tất cả loại" },
    { value: "PART_TIME", label: "Bán thời gian" },
    { value: "PROBATION", label: "Thử việc" },
    { value: "OFFICIAL", label: "Chính thức" },
  ];
  const statusOptions = [
    { value: "", label: "Tất cả trạng thái" },
    { value: "ACTIVE", label: "Hoạt động" },
    { value: "EXPIRED", label: "Hết hạn" },
  ];
  const companyOptions = [
    { value: "", label: "Tất cả công ty" },
    ...companyList.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <div className="base-container">
      <div
        className="base-header"
        style={{ flexDirection: "column", alignItems: "flex-start" }}
      >
        <div style={{ display: "flex" }}>
          <h2 className="base-title">Danh sách hợp đồng toàn công ty</h2>
        </div>
        <div className="base-actions">
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm theo số hợp đồng"
              value={tempFilters.searchTerm}
              onChange={(e) =>
                handleTempFilterChange("searchTerm", e.target.value)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApplyFilters();
              }}
            />
            <button
              className="btn btn-primary"
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={handleApplyFilters}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>

          {currentPermission?.USER_CONTRACT?.canCreate && (
            <button
              className="btn btn-primary"
              style={{ height: "40px" }}
              onClick={() => setCreateModalOpen(true)}
            >
              + Tạo hợp đồng
            </button>
          )}
        </div>
      </div>

      <div className="filter-bar">
        <label className="base-filter-group">
          Loại HĐ:
          <select
            value={tempFilters.contractType}
            onChange={(e) =>
              handleTempFilterChange("contractType", e.target.value)
            }
          >
            {contractTypeOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="base-filter-group">
          Công ty:
          <select
            value={tempFilters.companyId}
            onChange={(e) =>
              handleTempFilterChange("companyId", e.target.value)
            }
          >
            {companyOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="base-filter-group">
          Trạng thái:
          <select
            value={tempFilters.status}
            onChange={(e) => handleTempFilterChange("status", e.target.value)}
          >
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        {/* START: Filter action buttons */}
        <div className="filter-actions">
          <button
            className="btn btn-primary"
            style={{ height: "40px" }}
            onClick={handleApplyFilters}
          >
            <FontAwesomeIcon icon={faFilter} /> Áp dụng
          </button>
          <button
            className="btn btn-secondary"
            style={{ height: "40px" }}
            onClick={handleResetFilters}
          >
            <FontAwesomeIcon icon={faTimesCircle} /> Xóa bộ lọc
          </button>
        </div>
        {/* END: Filter action buttons */}
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th style={{ minWidth: "50px" }}>STT</th>
              <th style={{ minWidth: "150px" }}>Số hợp đồng </th>
              <th style={{ minWidth: "100px" }}>Loại hợp đồng </th>
              <th style={{ minWidth: "200px" }}>Công ty </th>
              <th style={{ minWidth: "150px" }}>Người sở hữu</th>
              <th style={{ minWidth: "150px" }}>Ngày hiệu lực</th>
              <th style={{ minWidth: "150px" }}>Ngày hết hạn</th>
              <th style={{ textAlign: "center", minWidth: "300px" }}>
                Hành động
              </th>
            </tr>
          </thead>
          <tbody>
            {contracts.length > 0 ? (
              contracts.map((contract, index) => (
                <tr key={contract.contractId}>
                  <td>{(currentPage - 1) * pageSize + index + 1}</td>
                  <td>{contract.contractNo}</td>
                  <td>
                    {contract.contractType === "PART_TIME" && "Bán thời gian"}
                    {contract.contractType === "PROBATION" && "Thử việc"}
                    {contract.contractType === "OFFICIAL" && "Chính thức"}
                  </td>
                  <td>{contract.company?.name || "—"}</td>
                  <td>{contract.user?.fullName || "—"}</td>
                  <td>{formatToDDMMYY(contract.effectiveDate)}</td>
                  <td>{formatToDDMMYY(contract.expiryDate)}</td>
                  <td style={{ textAlign: "center" }}>
                    <div className="action-button-group">
                      {currentPermission?.USER_CONTRACT?.canView && (
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedContractId(contract.contractId);
                            setModalViewDetail(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {currentPermission?.AUDIT_LOG?.canView && (
                        <button
                          className="btn btn-secondary"
                          onClick={() => {
                            setSelectedContractId(contract.contractId);
                            setModalHistory(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                        </button>
                      )}
                      {currentPermission?.USER_CONTRACT?.canDelete && (
                        <button
                          className="btn btn-danger"
                          onClick={() =>
                            handleDeleteContract(contract.contractId)
                          }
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
                <td colSpan="8" style={{ textAlign: "center" }}>
                  Không có hợp đồng nào phù hợp.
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

      <ModalAddContract
        show={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={() => {
          setCreateModalOpen(false);
          fetchContracts();
        }}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      <ModalContractDetail
        companyList={companyList}
        show={modalViewDetail}
        id={selectedContractId}
        onClose={() => setModalViewDetail(false)}
        onSave={() => {
          setModalViewDetail(false);
          fetchContracts();
        }}
        currentPermission={currentPermission}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      <ModalContractHistory
        id={selectedContractId}
        show={modalHistory}
        onClose={() => setModalHistory(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
    </div>
  );
};

export default AllCompanyContractList;
