// src/Components/Company/CompanyDetailsWrapper.jsx
import React, { useState, useEffect, useContext } from "react";
import { useParams, Outlet, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import Navbar from "../Utils/Navbar"; // Reusing the existing Navbar component
import "../../Styles/Project/ProjectDetails.css"; // Reuse general detail page styles
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";


export default function CompanyDetailsWrapper() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { API_BACK, accessToken } = useContext(AppContext);

  const [companyDetail, setCompanyDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCompanyDetail = async () => {
      if (!companyId || !accessToken) return;
      setIsLoading(true);
      setError(null);
      try {
        const response = await axios.get(`${API_BACK}/companies/${companyId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (response.data.success) {
          setCompanyDetail(response.data.data);
        } else {
          setError(response.data.message || "Không thể tải chi tiết công ty.");
        }
      } catch (err) {
        console.error("Error fetching company detail:", err);
        setError("Lỗi khi tải chi tiết công ty. Vui lòng thử lại.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchCompanyDetail();
  }, [companyId, accessToken, API_BACK]);

  const menuItems = [
    { label: "Thông tin công ty", path: `/manage/companies/${companyId}` }, // Default tab
    { label: "Nhân sự", path: `/manage/companies/${companyId}/personnel` },
  ];

  const handleGoBack = () => {
    navigate("/manage/companies"); // Navigate back to the main companies list
  };

  if (isLoading) {
    return (
      <div className="project-detail-page-loading">
        <p>Đang tải chi tiết công ty...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="project-detail-page-loading">
        <p>{error}</p>
        <button onClick={handleGoBack} className="back-button" style={{ marginTop: "20px" }}>
          <FontAwesomeIcon icon={faArrowLeft} /> Quay lại danh sách công ty
        </button>
      </div>
    );
  }

  if (!companyDetail) {
    return (
      <div className="project-detail-page-loading">
        <p>Không tìm thấy thông tin công ty.</p>
        <button onClick={handleGoBack} className="back-button" style={{ marginTop: "20px" }}>
          <FontAwesomeIcon icon={faArrowLeft} /> Quay lại danh sách công ty
        </button>
      </div>
    );
  }

  return (
    <div className="project-detail-page-container">
      <div className="project-detail-header">
        <h2>Công ty: {companyDetail.name}</h2>
        <button className="back-button" onClick={handleGoBack}>
          <FontAwesomeIcon icon={faArrowLeft} /> Quay lại
        </button>
      </div>
      
      {/* Use the existing Navbar component for tabs */}
      <Navbar menuItems={menuItems} />

      <div className="project-detail-body" style={{padding: '20px'}}> {/* Add padding to the body content */}
        {/* Outlet will render nested routes (CompanyDetailView or CompanyPersonnelTab) */}
        <Outlet context={{ companyDetail }} /> {/* Pass companyDetail via context to nested routes */}
      </div>
    </div>
  );
}