// src/Components/Company/Companies.jsx
import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
// import CompanyDetailView from "./CompanyDetailView"; // Remove this import
import AddCompanyModal from "./AddCompanyModal";
import "./../../Styles/Department/Department.css";
import { useNavigate } from "react-router-dom"; // Import useNavigate
import { toast } from "react-toastify";

export default function Companies() {
  const { API_BACK, accessToken, currentPermission, userInforFull } =
    useContext(AppContext);
  const navigate = useNavigate(); // Initialize useNavigate
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [createError, setCreateError] = useState(null);
  // const [selectedCompany, setSelectedCompany] = useState(null); // Remove this state
  // const [isEditing, setIsEditing] = useState(false); // Remove this state
  const [showAddModal, setShowAddModal] = useState(false);
  const [companyHistory, setCompanyHistory] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BACK}/companies`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (response.data.success) {
        setCompanies(response.data.data.companies || []);
        setError(null);
      } else {
        setError(response.data.message || "Lỗi khi lấy danh sách công ty");
        setCompanies([]);
      }
    } catch (err) {
      setError("Lỗi kết nối đến server");
      setCompanies([]);
    }
    setLoading(false);
  };

  // Change this function to navigate to the new details page
  const handleViewDetail = async (company) => {
    navigate(`/manage/companies/${company.id}`); // Navigate to the new URL
  };

  const handleSaveSuccess = () => {
    // This function can be passed down to CompanyDetailView if you want to
    // re-fetch the list of companies after a successful edit of a company.
    fetchCompanies();
  };

  const handleViewHistory = async (company) => {
    try {
      const response = await axios.get(
        `${API_BACK}/logs/companies/${company.id}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (response.data.success) {
        setCompanyHistory(
          Array.isArray(response.data.data) ? response.data.data : []
        );
        setShowHistoryModal(true);
      } else {
        // alert("Không thể lấy lịch sử công ty");
        toast.error("Không thể lấy lịch sử công ty");
        setCompanyHistory([]);
      }
    } catch (err) {
      // alert("Lỗi kết nối khi gọi lịch sử");
      const errorMessage =
        err?.response?.data?.message || "Lỗi kết nối khi gọi lịch sử";
      toast.error(errorMessage);
      setCompanyHistory([]);
    }
  };

  const handleDeleteRole = async (company) => {
    if (window.confirm(`Bạn có chắc muốn xóa công ty "${company.name}"?`)) {
      try {
        const response = await axios.delete(
          `${API_BACK}/companies/${company.id}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );
        if (response.data.success) {
          // alert("Xóa thành công");
          toast.success("Xóa thành công");
          fetchCompanies();
        } else {
          // alert("Lỗi: " + response.data.message);
          const errorMessage = response.data.message || "Xóa thất bại.";
          toast.error("Lỗi: " + errorMessage);
        }
      } catch (err) {
        // alert("Lỗi kết nối khi xóa công ty");
        console.error(err);
        const errorMessage =
          err?.response?.data?.message || "Lỗi kết nối khi xóa công ty";
        toast.error(errorMessage);
      }
    }
  };
  if (loading) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải thông tin công ty...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="base-container">
      {/* Removed the conditional rendering of selectedCompany and CompanyDetailView */}
      {/* selectedCompany ? ( ... ) : ( ... ) */}
      {/* Just render the list directly */}
      <>
        <div
          className="base-header"
          style={{ flexDirection: "column", alignItems: "flex-start" }}
        >
          <div style={{ display: "flex" }}>
            <h2 className="base-title">Danh sách công ty</h2>
          </div>
          <div className="base-actions">
            <div className="">
              {currentPermission?.COMPANY?.canCreate && (
                <button
                  className="btn btn-primary"
                  style={{ height: "40px" }}
                  onClick={() => setShowAddModal(true)}
                >
                  + Tạo công ty
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="table-wrapper" style={{ maxHeight: "57vh" }}>
          <table className="table-custom">
            <thead>
              <tr>
                <th style={{ minWidth: "40px" }}>STT</th>
                <th style={{ minWidth: "200px" }}>Tên công ty</th>
                <th style={{ textAlign: "center", minWidth: "100px" }}>
                  Mã số thuế
                </th>
                <th style={{ minWidth: "100px" }}>Ngành</th>
                <th style={{ textAlign: "center", minWidth: "300px" }}>
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody>
              {companies.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", padding: "8px" }}
                  >
                    Không có dữ liệu công ty
                  </td>
                </tr>
              )}
              {companies.map((company, index) => (
                <tr key={index} className="department-row">
                  <td>{index + 1}</td>
                  <td>{company.name}</td>
                  <td style={{ textAlign: "center" }}>{company.taxCode}</td>
                  <td>{company.industry}</td>
                  <td>
                    <div
                      className="action-buttons"
                      style={{ justifyContent: "center" }}
                    >
                      {(currentPermission?.COMPANY?.canView ||
                        userInforFull?.data?.organizationalRoles?.companies?.find(
                          (c) => c.id === company.id
                        )) && (
                        <button
                          className="btn btn-primary"
                          onClick={() => handleViewDetail(company)}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {currentPermission?.AUDIT_LOG?.canView && (
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleViewHistory(company)}
                        >
                          <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                        </button>
                      )}
                      {currentPermission?.COMPANY?.canDelete && (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteRole(company)}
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

        {showHistoryModal && (
          <div className="modal-history-department-overlay">
            <div className="modal-history-department-content">
              <button
                className="modal-close-btn"
                onClick={() => setShowHistoryModal(false)}
                title="Đóng"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
              <h2>Lịch sử thay đổi công ty</h2>
              <table className="history-history-department-table">
                <thead>
                  <tr>
                    <th>Phiên bản</th>
                    <th>Người cập nhật</th>
                    <th>Thời gian</th>
                    <th>Tên</th>
                    <th>Mã số thuế</th>
                    <th>Địa chỉ</th>
                    <th>Ngành</th>
                  </tr>
                </thead>
                <tbody>
                  {companyHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7}>Không có dữ liệu</td>
                    </tr>
                  ) : (
                    companyHistory.map((entry, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{entry.updatedBy}</td>
                        <td>{new Date(entry.updatedAt).toLocaleString()}</td>
                        <td>{entry.name}</td>
                        <td>{entry.taxCode}</td>
                        <td>{entry.address}</td>
                        <td>{entry.industry}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </>

      <AddCompanyModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={async (newCompany) => {
          try {
            const response = await axios.post(
              `${API_BACK}/companies`,
              newCompany,
              {
                headers: { Authorization: `Bearer ${accessToken}` },
              }
            );
            if (response.data.success) {
              toast.success("Tạo công ty thành công!");
              fetchCompanies();
            } else {
              // alert("Tạo thất bại: " + response.data.message);
              const errorMessage =
                response.data.message || "Tạo công ty thất bại.";
              toast.error("Lỗi: " + errorMessage);
            }
          } catch (err) {
            // alert("Lỗi khi tạo công ty");
            console.error("Lỗi khi tạo công ty:", err?.response?.data || err);
            const apiError = err?.response?.data;
            let errorMessage = apiError?.message || "Lỗi khi tạo công ty.";

            // Kiểm tra và lấy các lỗi chi tiết từ đối tượng 'data'
            if (apiError?.data && typeof apiError.data === "object") {
              const detailedError = Object.values(apiError.data).join(", ");
              if (detailedError) {
                errorMessage += `: ${detailedError}`;
              }
            }

            toast.error(errorMessage);
          }
        }}
      />
    </div>
  );
}
