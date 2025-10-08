// src/Components/Company/CompanyPersonnelTab.jsx
import React, { useState, useEffect, useContext } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import "../../Styles/Employees.css"; // Reuse existing employee list styles
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye } from "@fortawesome/free-solid-svg-icons"; // For view detail button

export default function CompanyPersonnelTab() {
  const { companyDetail } = useOutletContext(); // Get companyDetail from context
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const navigate = useNavigate();

  const [personnelList, setPersonnelList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPersonnel = async () => {
      if (!companyDetail?.id || !accessToken) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        // Assuming your API for advanced search can filter by companyId
        const response = await axios.get(
          `${API_BACK}/users/list`,

          {
            headers: { Authorization: `Bearer ${accessToken}` },
            params: {
              companyId: companyDetail.id,
              page: 0,
              size: 1000,
            },
          }
        );
        if (response.data.success) {
          setPersonnelList(response.data.data.data || []);
        } else {
          setError(response.data.message || "Không thể tải danh sách nhân sự.");
        }
      } catch (err) {
        console.error("Error fetching personnel:", err);
        setError("Lỗi khi tải danh sách nhân sự. Vui lòng thử lại.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchPersonnel();
  }, [companyDetail, accessToken, API_BACK]); // Re-fetch when companyDetail changes

  if (isLoading) {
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

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="employees-container">
      {/* Reusing employees-container for styling */}
      <h3 className="employees-title">
        Danh sách nhân sự của {companyDetail.name}
      </h3>
      {personnelList.length === 0 ? (
        <p className="no-results">Không có nhân sự nào thuộc công ty này.</p>
      ) : (
        <div className="table-wrapper">
          <table className="table-custom">
            <thead>
              <tr>
                <th>#</th>
                <th>Tên nhân sự</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Bộ phận</th>
                {currentPermission?.USER?.canView && <th>Hành động</th>}
              </tr>
            </thead>
            <tbody>
              {personnelList.map((user, index) => (
                <tr key={user.userId}>
                  <td>{index + 1}</td>
                  <td>{user.fullName}</td>
                  <td>{user.email}</td>
                  <td>{user.roleName}</td>
                  <td>{user.departmentName || "N/A"}</td>
                  {currentPermission?.USER?.canView && (
                    <td>
                      <button
                        className="btn btn-secondary"
                        onClick={() =>
                          window.open(
                            `/manage/user/profile/${user.userId}`,
                            "_blank",
                            "noopener,noreferrer"
                          )
                        }
                      >
                        <FontAwesomeIcon icon={faEye} /> Xem
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* For mobile view, you might want to adapt the card-style from Employees.jsx */}
      <div className="mobile-only">
        {personnelList.map((user) => (
          <div key={user.userId} className="company-mobile-card">
            {" "}
            {/* Reuse company-mobile-card for styling */}
            <p className="company-id">ID: {user.userId}</p>
            <p>
              <strong>Tên nhân sự:</strong> {user.fullName}
            </p>
            <p>
              <strong>Email:</strong> {user.email}
            </p>
            <p>
              <strong>Vai trò:</strong> {user.roleName}
            </p>
            <p>
              <strong>Bộ phận:</strong> {user.departmentName || "N/A"}
            </p>
            <div className="centered-buttons">
              <button
                className="btn btn-secondary"
                onClick={() => navigate(`/manage/user/profile/${user.userId}`)}
              >
                <FontAwesomeIcon icon={faEye} /> Xem
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
