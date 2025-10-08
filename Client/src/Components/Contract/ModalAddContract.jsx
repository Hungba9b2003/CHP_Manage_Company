// src/Components/AddContractModal.jsx

import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faSave,
  faBan,
  faSearch,
} from "@fortawesome/free-solid-svg-icons";
import Select from "react-select";
import axios from "axios";
import { toast } from "react-toastify";
import UserSearchModal from "./../UserSearch"; // Import component UserSearchModal

export default function AddContractModal({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [fileMode, setFileMode] = useState("link");
  const [file, setFile] = useState(null);
  const [userIdSelected, setUserIdSelected] = useState(null); // Thêm state để lưu thông tin người dùng
  const [showUserSearch, setShowUserSearch] = useState(false); // Thêm state để quản lý modal tìm kiếm người dùng

  const [newContract, setNewContract] = useState({
    companyId: "",
    contractNo: "",
    contractType: "0",
    effectiveDate: "",
    expiryDate: "",
    signDate: "",
    fileUrl: "",
  });

  const companyOptions = companies.map((company) => ({
    value: company.id,
    label: company.name,
  }));

  const fetchCompanies = async () => {
    try {
      const response = await axios.get(`${API_BACK}/companies`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      setCompanies(response.data.data.companies || []);
    } catch (err) {
      console.error("Lỗi khi lấy danh sách công ty:", err);
      setCompanies([]);
    }
  };

  useEffect(() => {
    if (show) {
      fetchCompanies();
      setNewContract({
        companyId: "",
        contractNo: "",
        contractType: "0",
        effectiveDate: "",
        expiryDate: "",
        signDate: "",
        fileUrl: "",
      });
      setFile(null);
      setFileMode("link");
      setUserIdSelected(null); // Reset người dùng đã chọn khi mở modal
    }
  }, [show, API_BACK, accessToken]);

  const validateForm = () => {
    const {
      companyId,
      contractNo,
      contractType,
      effectiveDate,
      expiryDate,
      signDate,
    } = newContract;

    if (!userIdSelected) {
      toast.error("Vui lòng chọn chủ sở hữu hợp đồng.");
      return false;
    }
    if (
      !companyId ||
      !contractNo ||
      contractType === "" ||
      !effectiveDate ||
      !expiryDate ||
      !signDate
    ) {
      toast.error("Vui lòng điền đầy đủ các trường bắt buộc.");
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewContract((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (selected) => {
    setNewContract((prev) => ({
      ...prev,
      companyId: selected ? selected.value : "",
    }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    // --- START: LOGIC KIỂM TRA NGÀY THÁNG BỔ SUNG ---
    const signDate = new Date(newContract.signDate);
    const effectiveDate = new Date(newContract.effectiveDate);
    const expiryDate = new Date(newContract.expiryDate);

    if (signDate > effectiveDate) {
      toast.error("Ngày ký không được muộn hơn ngày có hiệu lực.");
      return;
    }

    if (expiryDate < effectiveDate) {
      toast.error("Ngày hết hạn không được sớm hơn ngày có hiệu lực.");
      return;
    }
    // --- END: LOGIC KIỂM TRA NGÀY THÁNG BỔ SUNG ---

    const confirmSave = window.confirm(
      "Bạn có chắc chắn muốn tạo hợp đồng này?"
    );
    if (!confirmSave) return;

    setIsSubmitting(true);

    const formData = new FormData();

    // Chuẩn bị phần dữ liệu JSON
    const contractData = {
      companyId: newContract.companyId,
      userId: userIdSelected.userId,
      contractNo: newContract.contractNo,
      contractType: newContract.contractType,
      effectiveDate: newContract.effectiveDate,
      expiryDate: newContract.expiryDate,
      signDate: newContract.signDate,
      fileUrl: fileMode === "link" ? newContract.fileUrl : null,
    };

    // Thêm dữ liệu JSON vào formData
    formData.append(
      "data",
      new Blob([JSON.stringify(contractData)], { type: "application/json" })
    );

    // Thêm file nếu có
    if (fileMode === "upload" && file) {
      formData.append("file", file);
    }

    try {
      await axios.post(`${API_BACK}/contract/create`, formData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      toast.success("Tạo hợp đồng thành công!");
      onCreate(); // Gọi lại hàm để tải lại danh sách
    } catch (error) {
      console.error("Error creating contract:", error);
      toast.error(
        error.response?.data?.message || "Có lỗi xảy ra khi tạo hợp đồng."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!show) return null;

  return (
    <>
      {showUserSearch && (
        <UserSearchModal
          show={showUserSearch}
          onClose={() => setShowUserSearch(false)}
          onSelectUser={(user) => {
            setUserIdSelected(user);
            setShowUserSearch(false);
          }}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
      <div className="modal-overlay">
        <div
          className="modal-content fixed-layout"
          style={{ maxWidth: "800px" }}
        >
          <div className="modal-header">
            <h2 style={{ flex: 1 }}>Thêm hợp đồng mới</h2>
            <button className="modal-close-btn" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div className="modal-body" style={{ display: "flex", gap: "20px" }}>
            {/* Cột trái */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "15px",
              }}
            >
              <div className="form-group">
                <label>Chủ sở hữu hợp đồng</label>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <input
                    type="text"
                    value={userIdSelected?.fullName || ""}
                    placeholder="Chọn người dùng..."
                    readOnly
                    style={{ flex: 1, cursor: "pointer" }}
                    onClick={() => setShowUserSearch(true)}
                  />
                  <button
                    className="btn btn-primary"
                    style={{ height: "40px" }}
                    onClick={() => setShowUserSearch(true)}
                  >
                    <FontAwesomeIcon icon={faSearch} />
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Tên Công ty</label>
                <Select
                  name="companyId"
                  menuPosition="fixed"
                  options={companyOptions}
                  placeholder="Chọn công ty..."
                  onChange={handleSelectChange}
                  isClearable
                  menuPortalTarget={document.body}
                  styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                />
              </div>

              <div className="form-group">
                <label>Số hợp đồng</label>
                <input
                  name="contractNo"
                  value={newContract.contractNo}
                  onChange={handleChange}
                  type="text"
                  placeholder="Nhập số hợp đồng"
                />
              </div>

              <div className="form-group base-file-group">
                <label>Loại hợp đồng</label>
                <select
                  name="contractType"
                  value={newContract.contractType}
                  onChange={handleChange}
                >
                  <option value="0">Thử việc</option>
                  <option value="1">Chính thức</option>
                  <option value="2">Thời vụ</option>
                </select>
              </div>
            </div>

            {/* Cột phải */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "15px",
              }}
            >
              <div className="form-group">
                <label>Ngày ký</label>
                <input
                  type="date"
                  name="signDate"
                  value={newContract.signDate}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label>Ngày hiệu lực</label>
                <input
                  type="date"
                  name="effectiveDate"
                  value={newContract.effectiveDate}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>Ngày hết hạn</label>
                <input
                  type="date"
                  name="expiryDate"
                  value={newContract.expiryDate}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group base-file-group">
                <label>File hợp đồng</label>
                <select
                  value={fileMode}
                  onChange={(e) => setFileMode(e.target.value)}
                >
                  <option value="link">Dán link file</option>
                  <option value="upload">Tải file từ máy</option>
                </select>

                {fileMode === "upload" ? (
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => setFile(e.target.files[0])}
                  />
                ) : (
                  <input
                    type="text"
                    name="fileUrl"
                    placeholder="Dán link Google Drive..."
                    value={newContract.fileUrl}
                    onChange={handleChange}
                  />
                )}
                {fileMode === "upload" && file && (
                  <div className="file-preview-container">
                    <p>File đã chọn:</p>
                    {/* Check if the file type is an image to display a preview */}
                    {file.type.startsWith("image/") ? (
                      <a
                        href={URL.createObjectURL(file)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          style={{ width: "300px" }}
                          src={URL.createObjectURL(file)}
                          alt="File Preview"
                          className="file-preview-image"
                        />
                      </a>
                    ) : (
                      <a
                        href={URL.createObjectURL(file)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Xem file đã chọn
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="actions sticky-actions">
            <button className="btn btn-danger" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} /> Hủy
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              <FontAwesomeIcon icon={faSave} />
              {isSubmitting ? "Đang lưu..." : "Tạo hợp đồng"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
