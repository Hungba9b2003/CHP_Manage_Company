import React, { useState, useEffect, useContext } from "react";
import UserSearchModal from "../UserSearch";
import { AppContext } from "../../Context/AppContext";
import "./../../Styles/Company/Company.css";
import { toast } from 'react-toastify';

export default function AddCompanyModal({ isOpen, onClose, onSubmit }) {
  const { API_BACK, accessToken, handleZoomImage } = useContext(AppContext);

  const [selectedDirector, setSelectedDirector] = useState(null);
  const [modalSelectDirector, setModalSelectDirector] = useState(false);
  // const [logoPreview, setLogoPreview] = useState(""); // Removed
  // const [selectedFile, setSelectedFile] = useState(null); // Removed

  const [form, setForm] = useState({
    directorId: null,
    name: "",
    taxCode: "",
    address: "",
    phone: "",
    email: "",
    // logo: "", // Removed
    representativeName: "",
    establishedDate: "",
    industry: "",
    website: "",
  });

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
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.taxCode) {
      // alert("Vui lòng nhập đủ thông tin (Tên công ty và Mã số thuế).");
      toast.error("Vui lòng nhập đủ thông tin (Tên công ty và Mã số thuế).");
      return;
    }
    if (!selectedDirector) {
      // alert("Vui lòng chọn Giám đốc.");
      toast.error("Vui lòng chọn Giám đốc.");
      return;
    }

    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo Công ty này không?"
    );
    if (!confirm) return;

    try {
      const formData = new FormData(); // Khởi tạo FormData

      // Tạo đối tượng JSON chứa các trường dữ liệu form
      const dataToSend = {
        directorId: selectedDirector.userId,
        name: form.name,
        taxCode: form.taxCode,
        address: form.address,
        phone: form.phone,
        email: form.email,
        representativeName: form.representativeName,
        establishedDate: form.establishedDate,
        industry: form.industry,
        website: form.website,
      };

      // Thêm chuỗi JSON vào FormData với khóa 'data'
      formData.append("data", JSON.stringify(dataToSend));

      // Thêm một Blob rỗng cho trường 'logo'
      // Đây là cách gửi "empty value" cho trường file mà API yêu cầu
      formData.append("logo", new Blob([""], { type: "application/octet-stream" }), "");

      await onSubmit(formData); // Truyền formData đến hàm onSubmit

      // Reset form sau khi submit thành công
      setForm({
        directorId: null,
        name: "",
        taxCode: "",
        address: "",
        phone: "",
        email: "",
        representativeName: "",
        establishedDate: "",
        industry: "",
        website: "",
      });
      setSelectedDirector(null);
      onClose(); // Đóng modal
    } catch (err) {
      console.error("Lỗi khi tạo công ty:", err?.response?.data || err);
      // alert("Lỗi khi tạo công ty: " + (err?.response?.data?.message || err.message || "Không rõ lỗi"));
      const errorMessage = err?.response?.data?.message || err.message || "Không rõ lỗi";
      toast.error("Lỗi khi tạo công ty: " + errorMessage);
    }
  };

  // const handleLogoChange = (e) => { // Removed
  //   const file = e.target.files[0];
  //   if (!file) {
  //     setLogoPreview("");
  //     setSelectedFile(null);
  //     return;
  //   }

  //   setSelectedFile(file); // Lưu trữ file vào state mới

  //   const reader = new FileReader();
  //   reader.onloadend = () => {
  //     setLogoPreview(reader.result); // Tạo preview
  //   };
  //   reader.readAsDataURL(file);
  // };

  if (!isOpen) return null;

  return (
    <div className="company-modal-overlay">
      <div className="company-modal-content">
        <button className="company-modal-close-btn" onClick={onClose}>×</button>
        <h2 className="company-modal-title">Thêm công ty</h2>

        <form onSubmit={handleSubmit}> {/* Bọc nội dung form trong thẻ <form> */}
          <div className="company-modal-body">
            {/* Removed logo preview and upload */}
            {/* <div className="company-modal-left">
              {logoPreview ? (
                <img src={logoPreview} alt="logo" className="company-modal-avatar" />
              ) : (
                <div className="company-modal-avatar-placeholder">Logo</div>
              )}
              <label htmlFor="logo-upload" className="company-modal-logo-label">Add logo image</label>
              <input
                id="logo-upload"
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                style={{ display: "none" }}
              />
            </div> */}

            <div className="company-modal-right" style={{ width: "100%" }}> {/* Adjusted width for single column */}
              <div className="company-modal-row">
                <Field label="Tên công ty" name="name" value={form.name} onChange={handleChange} required={true} /> {/* Thêm required */}
                <div className="company-modal-field">
                  <label>Giám đốc</label>
                  <button
                    className={`btn-select-department-head ${selectedDirector ? "selected-user" : ""}`}
                    onClick={(e) => {
                      e.preventDefault(); // Ngăn chặn submit form khi click nút này
                      setModalSelectDirector(true);
                    }}
                    style={{ width: "100%", padding: "10px", marginTop: "4px" }}
                  >
                    {selectedDirector ? (
                      <>
                        <img
                          src={selectedDirector.avatarUrl}
                          alt={selectedDirector.fullName}
                          className="btn-select-avatar"
                          style={{ cursor: "zoom-in", width: 30, height: 30, borderRadius: "50%", marginRight: 8 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleZoomImage(selectedDirector.avatarUrl);
                          }}
                        />
                        <span className="btn-select-name">{selectedDirector.fullName}</span>
                      </>
                    ) : (
                      "Chọn giám đốc"
                    )}
                  </button>
                </div>
              </div>

              <div className="company-modal-row">
                <Field label="Người đại diện" name="representativeName" value={form.representativeName} onChange={handleChange} />
                <Field label="Địa chỉ trụ sở chính" name="address" value={form.address} onChange={handleChange} />
              </div>
              <div className="company-modal-row">
                <Field label="Email" name="email" value={form.email} onChange={handleChange} />
                <Field label="Website" name="website" value={form.website} onChange={handleChange} />
              </div>
              <div className="company-modal-row">
                <Field label="Số điện thoại" name="phone" value={form.phone} onChange={handleChange} />
                <Field label="Loại hình doanh nghiệp" name="industry" value={form.industry} onChange={handleChange} />
              </div>
              <div className="company-modal-row">
                <Field label="Ngày thành lập" name="establishedDate" type="date" value={form.establishedDate} onChange={handleChange} />
                <Field label="Mã số thuế" name="taxCode" value={form.taxCode} onChange={handleChange} required={true} /> {/* Thêm required */}
              </div>
            </div>
          </div>

          <div className="company-modal-submit">
            <button type="submit">Thêm</button> {/* Đặt type="submit" */}
          </div>
        </form>

        <UserSearchModal
          show={modalSelectDirector}
          onClose={() => setModalSelectDirector(false)}
          API_BACK={API_BACK}
          accessToken={accessToken}
          onSelectUser={(user) => {
            setSelectedDirector(user);
            setModalSelectDirector(false); // Đóng modal chọn user sau khi chọn
          }}
        />
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, type = "text", disabled = false, required = false }) {
  return (
    <div className="company-modal-field">
      <label>{label} {required && <span style={{ color: 'red' }}>*</span>}</label> {/* Thêm dấu * cho trường required */}
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
      />
    </div>
  );
}