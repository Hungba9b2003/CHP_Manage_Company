import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { useParams } from "react-router-dom";
import ModalContractDetail from "./ModalContractDetail";
import ModalContractHistory from "./ModalContractHistory";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import ModalAddContract from "./ModalAddContract";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faAngleLeft,
  faAngleRight,
  faSearch,
  faAngleDoubleLeft, // Thêm icon cho trang đầu
  faAngleDoubleRight, // Thêm icon cho trang cuối
} from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Contract/Contract.css";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const ContractList = () => {
  const { userId } = useParams();
  const {
    companyList,
    API_BACK,
    accessToken,
    userInfor,
    userInforById,
    setUserIdSelected,
    userIdSelected,
    fetchCompanyList,
    currentPermission,
    statusMap,
  } = useContext(AppContext);

  useEffect(() => {
    if (!companyList || companyList.length === 0) fetchCompanyList();
  }, [companyList, fetchCompanyList]);

  const [contracts, setContracts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState("");

  const [sortBy, setSortBy] = useState("effectiveDate");
  const [sortDir, setSortDir] = useState("desc");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedContractId, setSelectedContractId] = useState(null);
  const [modalAdd, setModalAdd] = useState(false);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [modalHistory, setModalHistory] = useState(false);

  const uidNow = userId ?? userInfor?.userId;

  const formatToDDMMYY = (dateArray) => {
    if (!Array.isArray(dateArray) || dateArray.length < 3) return "Không rõ";
    const [year, month, day] = dateArray;
    return `${String(day).padStart(2, "0")}/${String(month).padStart(
      2,
      "0"
    )}/${year}`;
  };

  const headers = [
    { key: "stt", label: "STT", minWidth: "40px" },
    { key: "contractNo", label: "Số hợp đồng", minWidth: "100px" },
    { key: "company", label: "Công ty", minWidth: "150px" },
    { key: "dates", label: "Ngày hiệu lực - hết hạn", minWidth: "100px" },
    { key: "actions", label: "Hành động", textAlign: "center" },
  ];

  // Logic tìm kiếm bằng nút bấm
  const handleSearchClick = () => {
    setSubmittedSearchTerm(searchTerm);
    setCurrentPage(1);
  };

  useEffect(() => {
    if (userId && userId !== userIdSelected) {
      setUserIdSelected(userId);
    }
  }, [userId, userIdSelected, setUserIdSelected]);

  useEffect(() => {
    if (!uidNow) return;
    if (uidNow === userInfor?.userId) {
      fetchMyContractList(uidNow);
    } else if (uidNow === userId) {
      fetchContractList(uidNow);
    }
  }, [uidNow, currentPage, itemsPerPage, submittedSearchTerm, sortBy, sortDir]);

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const fetchMyContractList = async (uid) => {
    const params = {
      userId: uid,
      search: submittedSearchTerm,
      size: itemsPerPage,
      page: currentPage - 1,
      sortBy: sortBy,
      sortDir: sortDir,
    };
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/contract/me/search`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: params,
      });

      if (res.data.success) {
        setContracts(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      }
      setIsLoading(false);
    } catch (err) {
      console.error("Lỗi khi lấy danh sách hợp đồng:", err);
      toast.error(
        err.response?.data?.message || "Lỗi khi lấy danh sách hợp đồng."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fetchContractList = async (uid) => {
    const params = {
      userId: uid,
      search: submittedSearchTerm,
      size: itemsPerPage,
      page: currentPage - 1,
      sortBy: sortBy,
      sortDir: sortDir,
    };
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/contract/search`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: params,
      });
      if (res.data.success) {
        setContracts(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
      }
      setIsLoading(false);
    } catch (err) {
      console.error("Lỗi khi lấy danh sách hợp đồng:", err);
      toast.error(
        err.response?.data?.message || "Lỗi khi lấy danh sách hợp đồng."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteContract = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa hợp đồng này?")) {
      try {
        const res = await axios.delete(`${API_BACK}/contract/delete/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (res.data.success) {
          toast.success("Xóa hợp đồng thành công!");
          fetchContractList(uidNow);
        } else {
          toast.error("Không thể xóa hợp đồng này.");
        }
      } catch (err) {
        console.error("Lỗi khi xóa hợp đồng:", err);
        toast.error(
          err.response?.data?.message ||
            "Có lỗi xảy ra khi xóa hợp đồng hoặc không có quyền"
        );
      }
    }
  };

  const getPaginationPages = (current, total, maxVisible = 5) => {
    const pages = [];
    const sidePages = Math.floor((maxVisible - 1) / 2);
    let startPage, endPage;

    if (total <= maxVisible) {
      startPage = 1;
      endPage = total;
    } else if (current <= sidePages + 1) {
      startPage = 1;
      endPage = maxVisible;
    } else if (current + sidePages >= total) {
      startPage = total - maxVisible + 1;
      endPage = total;
    } else {
      startPage = current - sidePages;
      endPage = current + sidePages;
    }

    if (startPage > 1) {
      pages.push(1);
      if (startPage > 2) pages.push("...");
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    if (endPage < total) {
      if (endPage < total - 1) pages.push("...");
      pages.push(total);
    }
    return pages;
  };

  if (
    !currentPermission ||
    (!currentPermission?.USER_CONTRACT?.canView && uidNow !== userInfor?.userId)
  ) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <h2>Bạn không có quyền truy cập vào chức năng này.</h2>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div
        className="base-header"
        style={{
          flexDirection: "column",
          alignItems: "flex-start",
          display: "flex",
        }}
      >
        <div style={{ display: "flex" }}>
          <h2 className="base-title">
            Danh sách hợp đồng:{" "}
            {userId && userInforById
              ? userInforById.firstName || userInforById.lastName
                ? `${userInforById.firstName || ""} ${
                    userInforById.lastName || ""
                  }`.trim()
                : "Người dùng chưa có tên"
              : userInfor && userInfor.userInfo
              ? userInfor.userInfo.firstName || userInfor.userInfo.lastName
                ? `${userInfor.userInfo.firstName || ""} ${
                    userInfor.userInfo.lastName || ""
                  }`.trim()
                : "Người dùng chưa có tên"
              : "Đang tải..."}
          </h2>
        </div>
        <div className="base-actions">
          <div className="actions-left">
            {currentPermission?.USER_CONTRACT?.canCreate && (
              <button
                className="btn btn-primary"
                style={{ height: "40px" }}
                onClick={() => setModalAdd(true)}
              >
                + Tạo hợp đồng
              </button>
            )}
            <div className="search-container_header">
              <input
                className="search-container_header_input"
                placeholder="Tìm theo tên hợp đồng"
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
          <div className="actions-right">
            <label className="base-filter-group">
              Sắp xếp theo:
              <select
                className="base-filter-group"
                style={{ minWidth: "150px" }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="effectiveDate">Ngày hiệu lực</option>
                <option value="contractNo">Số hợp đồng</option>
              </select>
              <select
                className="base-filter-group"
                value={sortDir}
                onChange={(e) => setSortDir(e.target.value)}
              >
                <option value="asc">Tăng dần</option>
                <option value="desc">Giảm dần</option>
              </select>
            </label>
            <label className="base-filter-group">
              Số mục mỗi trang:
              <select
                className="base-filter-group"
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  changePage(1);
                }}
              >
                <option value={5}>5 / trang</option>
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </label>
          </div>
        </div>
      </div>
      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th style={{ minWidth: "40px" }}>STT</th>
              <th style={{ minWidth: "100px" }}>Số hợp đồng</th>
              <th style={{ minWidth: "150px" }}>Công ty</th>
              <th style={{ minWidth: "100px" }}>Ngày hiệu lực - hết hạn</th>
              <th style={{ textAlign: "center" }}>Hành động</th>
            </tr>
          </thead>
          {isLoading ? (
            <tbody>
              <tr>
                <td
                  colSpan={headers.length}
                  style={{ textAlign: "center", padding: "20px" }}
                >
                  <div className="spinner-container">
                    <div className="spinner"></div>
                    <p>Đang tải dữ liệu hợp đồng...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {contracts.length > 0 ? (
                contracts.map((contract, index) => {
                  return (
                    <tr key={contract.contractId}>
                      <td>{indexOfFirstPage + index + 1}</td>
                      <td>{contract.contractNo}</td>
                      <td>{contract.companyName}</td>
                      <td>
                        {formatToDDMMYY(contract.effectiveDate)}
                        {contract.expiryDate ? (
                          <>
                            {" "}
                            -{" "}
                            <span style={{ color: "#4a90e2" }}>
                              {formatToDDMMYY(contract.expiryDate)}
                            </span>
                          </>
                        ) : (
                          <>
                            {" "}
                            -{" "}
                            <span style={{ color: "#e74c3c" }}>
                              Vô thời hạn
                            </span>
                          </>
                        )}
                      </td>
                      <td>
                        <div className="action-buttons">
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
                              <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch
                              sử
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
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={headers.length}
                    style={{
                      textAlign: "center",
                      color: "#6c757d",
                      fontStyle: "italic",
                    }}
                  >
                    Không có hợp đồng nào.
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      </div>

      {totalPages > 1 && (
        <div className="employees-pagination">
          {/* Nút lùi về trang đầu */}
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(1)}
          >
            <FontAwesomeIcon icon={faAngleDoubleLeft} />
          </button>
          {/* Nút lùi lại 1 trang */}
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(currentPage - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>
          {/* Danh sách các nút trang */}
          {getPaginationPages(currentPage, totalPages).map((page, index) => (
            <React.Fragment key={index}>
              {page === "..." ? (
                <span className="pagination-ellipsis">...</span>
              ) : (
                <button
                  className={`btn-pagination ${
                    currentPage === page ? "active" : ""
                  }`}
                  onClick={() => changePage(page)}
                >
                  {page}
                </button>
              )}
            </React.Fragment>
          ))}
          {/* Nút tiến lên 1 trang */}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(currentPage + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
          {/* Nút tiến đến trang cuối */}
          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(totalPages)}
          >
            <FontAwesomeIcon icon={faAngleDoubleRight} />
          </button>
        </div>
      )}

      <ModalAddContract
        show={modalAdd}
        uid={uidNow}
        onClose={() => setModalAdd(false)}
        onCreate={() => {
          setModalAdd(false);
          fetchContractList(uidNow);
        }}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      <ModalContractDetail
        companyList={companyList}
        show={modalViewDetail}
        id={selectedContractId}
        uid={uidNow}
        currentPermission={currentPermission}
        onClose={() => setModalViewDetail(false)}
        onSave={() => {
          setModalViewDetail(false);
          fetchContractList(uidNow);
        }}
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

export default ContractList;
