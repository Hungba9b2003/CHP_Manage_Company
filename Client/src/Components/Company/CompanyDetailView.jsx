// src/Components/Company/CompanyDetailView.jsx
import React, {
  useState,
  useEffect,
  memo,
  useContext,
  useRef,
  useCallback,
} from "react";

import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import UserSearchModal from "../UserSearch";
import "./../../Styles/Company/Company.css";
import { useOutletContext, useParams } from "react-router-dom";
import { toast } from "react-toastify";

// **QUAN TRỌNG:** Import ảnh default trực tiếp để Webpack xử lý đường dẫn ổn định
import defaultImage from "../../assets/user/avatar/imageDefault.jpg"; // <-- THÊM DÒNG NÀY VÀO ĐẦU FILE
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBan,
  faEdit,
  faSave,
  faUpload,
} from "@fortawesome/free-solid-svg-icons";
const Field = memo(
  ({ label, name, value, onChange, type = "text", readOnly }) => (
    <div className="company-field">
      <label>{label}</label>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        className={readOnly ? "readonly" : ""}
      />
    </div>
  )
);

export default function CompanyDetailView({ onSaveSuccess }) {
  const { companyId } = useParams();
  const { API_BACK, accessToken, handleZoomImage, currentPermission } =
    useContext(AppContext);

  const [companyData, setCompanyData] = useState(null); // State riêng để lưu dữ liệu công ty
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const [selectedDirector, setSelectedDirector] = useState(null);
  const [modalSelectDirector, setModalSelectDirector] = useState(false);

  const [logoFile, setLogoFile] = useState(null); // File object for new upload
  const fileInputRef = useRef(null);

  // Đường dẫn ảnh default đã được import. Giá trị này sẽ là URL ổn định do Webpack cung cấp.
  const defaultLogoPath = defaultImage;

  const [currentDisplayedLogo, setCurrentDisplayedLogo] =
    useState(defaultLogoPath);

  // Effect 1: Tải dữ liệu công ty và khởi tạo form, director.
  // Đây là nguồn dữ liệu chính của component.
  useEffect(() => {
    const fetchCompanyData = async () => {
      if (!companyId || !accessToken) return;
      try {
        const response = await axios.get(`${API_BACK}/companies/${companyId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (response.data.success) {
          const fetchedCompany = response.data.data;
          setCompanyData(fetchedCompany); // Lưu dữ liệu gốc
          setForm({ ...fetchedCompany }); // Khởi tạo form
          setSelectedDirector(fetchedCompany.director || null); // Khởi tạo director
          setIsEditing(false); // Đảm bảo không ở chế độ chỉnh sửa khi tải mới
          setLogoFile(null); // Xóa file logo đang chọn để hiển thị logo từ API

          // Đặt URL logo ban đầu khi dữ liệu công ty được fetch
          // Logic này sẽ được ưu tiên hơn so với logoFile nếu logoFile là null
          if (fetchedCompany.logo) {
            const fullLogoUrl = fetchedCompany.logo.startsWith("http")
              ? fetchedCompany.logo
              : `${API_BACK}/static/logos/${fetchedCompany.logo}`;
            setCurrentDisplayedLogo(fullLogoUrl);
          } else {
            setCurrentDisplayedLogo(defaultLogoPath); // Sử dụng URL ổn định từ import
          }
        }
      } catch (err) {
        console.error("Lỗi khi tải dữ liệu công ty:", err);
        setMessage("Không thể tải thông tin công ty.");
      }
    };

    fetchCompanyData(); // Gọi hàm fetch khi companyId hoặc accessToken thay đổi
    setMessage(""); // Xóa thông báo lỗi/thành công khi tải lại
  }, [companyId, accessToken, API_BACK, defaultLogoPath]); // Thêm defaultLogoPath vào dependency

  // Effect 2: Xử lý hiển thị preview logo từ file được chọn.
  // Effect này sẽ GHI ĐÈ lên currentDisplayedLogo được đặt bởi Effect 1 khi logoFile thay đổi.
  useEffect(() => {
    if (logoFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentDisplayedLogo(reader.result); // Set preview làm ảnh hiển thị
      };
      reader.readAsDataURL(logoFile);
    } else if (companyData) {
      // QUAN TRỌNG: Nếu logoFile trở lại null (sau khi lưu hoặc hủy),
      // và companyData đã có, đảm bảo hiển thị logo từ companyData.
      if (companyData.logo) {
        const fullLogoUrl = companyData.logo.startsWith("http")
          ? companyData.logo
          : `${API_BACK}/static/logos/${companyData.logo}`;
        setCurrentDisplayedLogo(fullLogoUrl);
      } else {
        setCurrentDisplayedLogo(defaultLogoPath); // Sử dụng URL ổn định từ import
      }
    }
  }, [logoFile, companyData, API_BACK, defaultLogoPath]); // Phụ thuộc vào logoFile, companyData, API_BACK, defaultLogoPath

  useEffect(() => {
    if (selectedDirector) {
      setForm((prev) => ({
        ...prev,
        directorId: selectedDirector.userId,
      }));
    }
  }, [selectedDirector]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) =>
      prev[name] === value ? prev : { ...prev, [name]: value }
    );
  };

  const handleLogoChange = useCallback((e) => {
    const file = e.target.files[0];
    setLogoFile(file); // Cập nhật state logoFile, điều này sẽ kích hoạt Effect 2
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payloadData = {
        id: form.id,
        name: form.name,
        taxCode: form.taxCode,
        address: form.address,
        phone: form.phone,
        email: form.email,
        representativeName: form.representativeName,
        establishedDate: form.establishedDate,
        industry: form.industry,
        website: form.website,
        directorId: selectedDirector?.userId ?? null,
      };

      const formData = new FormData();
      formData.append("data", JSON.stringify(payloadData));

      if (logoFile) {
        formData.append("logo", logoFile);
      }

      const response = await axios.put(
        `${API_BACK}/companies/${form.id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.data.success) {
        // setMessage("Cập nhật thành công!");
        toast.success("Cập nhật thành công!");
        setIsEditing(false);

        // **QUAN TRỌNG:** Sau khi lưu thành công, re-fetch dữ liệu CÔNG TY TRỰC TIẾP ở đây
        // Điều này sẽ cập nhật companyData, và kích hoạt Effect 1 để refresh toàn bộ form và logo.
        const detailResponse = await axios.get(
          `${API_BACK}/companies/${form.id}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (detailResponse.data.success) {
          setCompanyData(detailResponse.data.data); // Kích hoạt Effect 1
          setLogoFile(null); // Đảm bảo xóa file preview sau khi lưu thành công
        }

        if (onSaveSuccess) onSaveSuccess();
      } else {
        // setMessage(response.data.message || "Cập nhật thất bại");
        const errorMessage = response.data.message || "Cập nhật thất bại.";
        toast.error(errorMessage);
      }
    } catch (err) {
      console.error("Lỗi khi cập nhật công ty:", err?.response?.data || err);
      const apiError = err?.response?.data;
      let errorMessage = apiError?.message || "Lỗi khi cập nhật công ty.";

      if (apiError?.data && typeof apiError.data === "object") {
        const detailedError = Object.values(apiError.data).join(", ");
        if (detailedError) {
          errorMessage += `: ${detailedError}`;
        }
      }

      toast.error(errorMessage);
    }
    setSaving(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset form về trạng thái ban đầu từ companyData
    if (companyData?.id) {
      setForm({ ...companyData });
      setSelectedDirector(companyData.director || null);
    }
    setLogoFile(null); // Xóa file đã chọn. Điều này sẽ kích hoạt Effect 2 để hiển thị lại logo gốc
    setMessage(""); // Xóa thông báo lỗi/thành công
  };

  if (!companyData) {
    // Sử dụng companyData để kiểm tra trạng thái tải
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
    <div className="company-detail-container">
      <h2 className="company-detail-title" style={{ marginLeft: "-30px" }}>
        Thông tin công ty
      </h2>

      <div className="company-detail-body">
        {/* Phần Logo */}
        <div className="company-detail-logo">
          <img
            src={currentDisplayedLogo} // Sử dụng state currentDisplayedLogo
            alt="Company Logo"
            className="company-logo-img company-logo-circle" // Class cho bo tròn
            onClick={() => handleZoomImage(currentDisplayedLogo)}
            style={{ cursor: "zoom-in" }}
            // **CÁCH KHẮC PHỤC LỖI NHẤP NHÁY VÀ GỌI LẠI:**
            // Đảm bảo onError chỉ chạy một lần và đặt lại src nếu cần.
            // Nếu currentDisplayedLogo là đường dẫn lỗi, onError sẽ thay thế bằng defaultLogoPath.
            // Nếu defaultLogoPath cũng lỗi, onError sẽ không chạy lại trên chính nó.
            onError={(e) => {
              if (e.target.src !== defaultLogoPath) {
                // Nếu ảnh hiện tại không phải default và lỗi
                e.target.onerror = null; // Ngăn không cho sự kiện này kích hoạt lại vô hạn trên cùng một ảnh
                e.target.src = defaultLogoPath; // Đặt lại src thành ảnh default
              }
            }}
          />
          {isEditing && (
            <>
              <button
                style={{ marginLeft: "-25px", marginTop: "10px" }}
                className="btn btn-secondary" // Sử dụng class CSS của button
                onClick={() => fileInputRef.current.click()} // Kích hoạt input file
              >
                <FontAwesomeIcon
                  icon={faUpload}
                  style={{ marginRight: "8px" }}
                />
                Chọn logo mới
              </button>
              <input
                id="logo-upload"
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                style={{ display: "none" }} // Ẩn input file gốc
                ref={fileInputRef}
              />
            </>
          )}
        </div>

        <div className="company-detail-info" style={{ width: "100%" }}>
          <Field
            label="Tên công ty"
            name="name"
            value={form.name || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />

          <div className="company-field">
            <label>Giám đốc</label>
            <button
              onClick={() => setModalSelectDirector(true)}
              disabled={!isEditing}
              className={`btn-select-department-head ${
                selectedDirector ? "selected-user" : ""
              }`}
            >
              {selectedDirector ? (
                <>
                  <img
                    src={selectedDirector.avatarUrl || defaultLogoPath} // Sử dụng defaultLogoPath cho avatar
                    alt={selectedDirector.fullName}
                    className="company-director-avatar"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isEditing)
                        handleZoomImage(
                          selectedDirector.avatarUrl || defaultLogoPath
                        );
                    }}
                  />
                  {selectedDirector.fullName}
                </>
              ) : (
                "Chọn giám đốc"
              )}
            </button>
          </div>

          <Field
            label="Người đại diện"
            name="representativeName"
            value={form.representativeName || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Địa chỉ"
            name="address"
            value={form.address || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Email"
            name="email"
            value={form.email || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Website"
            name="website"
            value={form.website || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Số điện thoại"
            name="phone"
            value={form.phone || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Loại hình doanh nghiệp"
            name="industry"
            value={form.industry || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Ngày thành lập"
            name="establishedDate"
            type="date"
            value={
              form.establishedDate
                ? new Date(form.establishedDate).toISOString().slice(0, 10)
                : ""
            }
            onChange={handleChange}
            readOnly={!isEditing}
          />
          <Field
            label="Mã số thuế"
            name="taxCode"
            value={form.taxCode || ""}
            onChange={handleChange}
            readOnly={!isEditing}
          />
        </div>
      </div>

      <div className="company-detail-footer">
        {isEditing ? (
          <>
            {/* Nút Hủy và Lưu */}
            <button
              onClick={handleCancelEdit}
              className="btn btn-danger"
              style={{ marginRight: "10px" }}
            >
              <FontAwesomeIcon icon={faBan} />
              Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary"
            >
              <FontAwesomeIcon icon={faSave} />
              {saving ? "Đang lưu..." : "Lưu"}
            </button>
          </>
        ) : (
          <>
            {currentPermission?.COMPANY?.canUpdate && (
              <button
                onClick={() => setIsEditing(true)}
                className="btn btn-primary"
              >
                <FontAwesomeIcon icon={faEdit} />
                Chỉnh sửa
              </button>
            )}
          </>
        )}
      </div>

      {message && <p className="company-message">{message}</p>}

      <UserSearchModal
        show={modalSelectDirector}
        onClose={() => setModalSelectDirector(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
        onSelectUser={(user) => {
          setSelectedDirector(user);
          setModalSelectDirector(false);
        }}
      />
    </div>
  );
}
