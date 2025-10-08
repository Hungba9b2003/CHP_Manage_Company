import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBan,
  faSave,
  faEdit,
  faPaperPlane,
  faUserPen,
  faEye,
} from "@fortawesome/free-solid-svg-icons"; // Thêm icon
import axios from "axios";
import Select from "react-select";
import { toast } from "react-toastify";

// START: Import modal tìm kiếm người dùng
import UserSearchModal from "./../../Components/UserSearch";
import { Navigate } from "react-router-dom";
// END: Import modal tìm kiếm người dùng

export default function ContractDetail({
  onClose,
  onSave,
  id,
  show,
  uid, // uid này là ID của người dùng đang được xem, sẽ được dùng làm giá trị ban đầu
  userInfor,
  API_BACK,
  accessToken,
  companyList,
  currentPermission,
}) {
  const [contractDetail, setContractDetail] = useState({});
  const [editedContract, setEditedContract] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [fileMode, setFileMode] = useState("link");
  const [file, setFile] = useState(null);

  // START: State để điều khiển modal tìm kiếm người dùng
  const [isUserSearchModalOpen, setIsUserSearchModalOpen] = useState(false);
  // END: State để điều khiển modal tìm kiếm người dùng

  const fetchContractDetail = async () => {
    try {
      const response = await axios.get(`${API_BACK}/contract/detail/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        // params được gửi lên để lấy chi tiết, uid là id của người sở hữu hợp đồng
        params: { userId: uid, contractId: id },
      });
      const data = response.data.data;
      setContractDetail(data);
      // Gán cả userId vào state editedContract để sẵn sàng cho việc cập nhật
      setEditedContract({ ...data, userId: data.userId });
    } catch (error) {
      console.error("Error fetching contract detail:", error);
      toast.error("Không thể tải chi tiết hợp đồng.");
    }
  };
  useEffect(() => {
    if (
      companyList.length > 0 &&
      contractDetail &&
      contractDetail.companyName
    ) {
      const matchedCompany = companyList.find(
        (c) => c.name === contractDetail.companyName
      );

      setEditedContract((prev) => ({
        ...prev,
        companyId: matchedCompany?.id || "",
      }));
    }
  }, [companyList, contractDetail]);

  useEffect(() => {
    if (show && id) {
      fetchContractDetail();
    } else if (!show) {
      setContractDetail(null);
      setEditedContract(null);
      setIsEditing(false);
    }
  }, [show, id, accessToken, API_BACK]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "Không có";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "Không có";
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  function formatDateForInput(dateStr) {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditedContract((prev) => ({ ...prev, [name]: value }));
  };

  // START: Hàm xử lý khi chọn một người dùng từ modal
  const handleSelectUser = (selectedUser) => {
    setEditedContract((prev) => ({
      ...prev,
      userId: selectedUser.userId,
      userFullName: selectedUser.fullName,
    }));
    setIsUserSearchModalOpen(false); // Đóng modal sau khi chọn
  };
  // END: Hàm xử lý khi chọn một người dùng từ modal

  const handleSave = async () => {
    const signDate = new Date(editedContract.signDate);
    const effectiveDate = new Date(editedContract.effectiveDate);
    const expiryDate = new Date(editedContract.expiryDate);

    if (signDate > effectiveDate) {
      toast.error("Ngày ký không được muộn hơn ngày có hiệu lực.");
      return;
    }

    if (expiryDate < effectiveDate) {
      toast.error("Ngày hết hạn không được sớm hơn ngày có hiệu lực.");
      return;
    }
    const confirmSave = window.confirm("Bạn có chắc muốn lưu các thay đổi?");
    if (!confirmSave) return;

    try {
      const formData = new FormData();
      if (file) {
        formData.append("file", file);
      }

      const dataToSend = {
        // START: Sửa userId để lấy từ state đã được chỉnh sửa
        userId: Number(editedContract.userId),
        // END: Sửa userId
        contractId: id,
        companyId: editedContract.companyId,
        contractNo: editedContract.contractNo,
        contractType: editedContract.contractType,
        effectiveDate: formatDateForInput(editedContract.effectiveDate),
        expiryDate: formatDateForInput(editedContract.expiryDate),
        signDate: formatDateForInput(editedContract.signDate),
        fileUrl: fileMode === "link" ? editedContract.fileUrl || null : null,
      };

      formData.append("data", JSON.stringify(dataToSend));

      await axios.put(`${API_BACK}/contract/update`, formData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setIsEditing(false);
      onSave(); // Gọi lại hàm onSave để tải lại danh sách
      toast.success("Cập nhật hợp đồng thành công.");
    } catch (error) {
      console.error("Lỗi khi lưu hợp đồng:", error);
      let errorMessage = "Lỗi hệ thống, không thể lưu hợp đồng.";

      if (error.response && error.response.data) {
        const responseData = error.response.data;
        errorMessage = responseData.message || "Đã xảy ra lỗi không xác định.";
        if (
          responseData.data &&
          typeof responseData.data === "object" &&
          Object.keys(responseData.data).length > 0
        ) {
          const firstError = Object.values(responseData.data)[0];
          errorMessage += `: ${firstError}`;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      toast.error(errorMessage);
    }
  };

  const handleCancelEdit = () => {
    setEditedContract(contractDetail);
    setIsEditing(false);
  };
  if (!show) return null;
  if (!contractDetail) {
    return (
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "500px", width: "90%" }}
        >
          <div
            className="spinner-container"
            style={{ padding: "50px", textAlign: "center" }}
          >
            <button
              className="modal-close-btn"
              onClick={() => {
                handleCancelEdit();
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <div className="spinner"></div>
            <p>Đang tải thông tin...</p>
          </div>
        </div>
      </div>
    );
  }
  const companyOptions = companyList.map((company) => ({
    value: company.id,
    label: company.name,
  }));
  const contract = isEditing ? editedContract : contractDetail;

  return (
    <div className="modal-overlay">
      <div className="modal-content fixed-layout" style={{ maxWidth: "800px" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ flex: 1 }}>
            <h2>Chi tiết hợp đồng: {contract.contractNo}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body" style={{ display: "flex", gap: "20px" }}>
          {/* Cột trái */}
          <div style={{ flex: 1 }}>
            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Số hợp đồng:</label>
              {isEditing ? (
                <input
                  name="contractNo"
                  value={contract.contractNo || ""}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="static-text">{contract.contractNo}</p>
              )}
            </div>

            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Loại hợp đồng:</label>
              {isEditing ? (
                <select
                  style={{ marginBottom: "0px" }}
                  name="contractType"
                  value={contract.contractType}
                  onChange={handleInputChange}
                >
                  <option value={"PROBATION"}>Thử việc</option>
                  <option value={"OFFICIAL"}>Chính thức</option>
                  <option value={"PART_TIME"}>Bán thời gian</option>
                </select>
              ) : (
                <p className="static-text">
                  {contract.contractType === "PROBATION"
                    ? "Thử việc"
                    : contract.contractType === "OFFICIAL"
                    ? "Chính thức"
                    : "Bán thời gian"}
                </p>
              )}
            </div>

            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Công ty:</label>
              {isEditing ? (
                <Select
                  menuPortalTarget={document.body}
                  styles={{
                    menuPortal: (base) => ({
                      ...base,
                      zIndex: 9999, // Đảm bảo menu luôn nổi lên trên modal
                    }),
                  }}
                  name="companyId"
                  options={companyOptions}
                  value={
                    companyOptions.find(
                      (opt) => opt.value === contract.companyId
                    ) || null
                  }
                  onChange={(selectedOption) =>
                    setEditedContract((prev) => ({
                      ...prev,
                      companyId: selectedOption?.value || null,
                      companyName: selectedOption?.label || "",
                    }))
                  }
                  placeholder="Chọn công ty"
                  isClearable
                />
              ) : (
                <p className="static-text">{contract.companyName}</p>
              )}
            </div>

            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Ngày hiệu lực:</label>
              {isEditing ? (
                <input
                  type="date"
                  name="effectiveDate"
                  value={formatDateForInput(contract.effectiveDate) || ""}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="static-text">
                  {formatDate(contract.effectiveDate)}
                </p>
              )}
            </div>
            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Ngày hết hạn:</label>
              {isEditing ? (
                <input
                  type="date"
                  name="expiryDate"
                  value={formatDateForInput(contract.expiryDate) || ""}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="static-text">{formatDate(contract.expiryDate)}</p>
              )}
            </div>
          </div>

          {/* Cột phải */}
          <div style={{ flex: 1 }}>
            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Ngày ký:</label>
              {isEditing ? (
                <input
                  type="date"
                  name="signDate"
                  value={formatDateForInput(contract.signDate) || ""}
                  onChange={handleInputChange}
                />
              ) : (
                <p className="static-text">{formatDate(contract.signDate)}</p>
              )}
            </div>

            {/* START: Thay đổi trường chủ sở hữu */}
            <div className="detail-group">
              <label>Chủ sở hữu:</label>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <p className="static-text" style={{ margin: 0 }}>
                  {contract.userFullName || "Không có"}
                </p>
                {/* 
                <button className="btn btn-secondary" style={{ height: "40px" }} onClick={() => window.open(`/manage/users/infor/${uid}`, '_blank')}>
                  <FontAwesomeIcon icon={faEye} /> Xem
                </button> */}
              </div>
            </div>
            {/* END: Thay đổi trường chủ sở hữu */}

            <div className="detail-group base-file-group">
              {isEditing ? (
                <>
                  {contract.fileUrl && (
                    <div style={{ marginBottom: "10px" }}>
                      <p>File hiện tại:</p>
                      <img
                        className="certificate-file-preview"
                        src={
                          contract.fileUrl.endsWith(".pdf")
                            ? "https://upload.wikimedia.org/wikipedia/commons/8/87/PDF_file_icon.svg"
                            : contract.fileUrl
                        }
                        alt="Ảnh chứng chỉ hiện tại"
                        onClick={() => window.open(contract.fileUrl, "_blank")}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png";
                        }}
                        style={{
                          width: "150px",
                          height: "auto",
                          objectFit: "cover",
                          cursor: "pointer",
                          border: "1px solid #ccc",
                          borderRadius: "6px",
                        }}
                      />
                    </div>
                  )}
                  <p>File sửa:</p>
                  <select
                    value={fileMode}
                    onChange={(e) => {
                      const choice = e.target.value;
                      setFileMode(choice);
                      if (choice === "upload") {
                        setContractDetail((prev) => ({
                          ...prev,
                          fileUrl: "",
                        }));
                      } else {
                        setFile(null);
                      }
                    }}
                    style={{ marginBottom: "10px" }}
                  >
                    <option
                      value="link"
                      onClick={() => {
                        setContractDetail((prev) => ({
                          ...prev,
                          fileUrl: contract.target.value,
                        }));
                      }}
                    >
                      Nhập link Google Drive
                    </option>
                    <option value="upload">Tải lên file từ máy</option>
                  </select>

                  {fileMode === "upload" ? (
                    <>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setFile(e.target.files[0])}
                      />
                    </>
                  ) : (
                    <input
                      type="text"
                      placeholder="Dán link Google Drive..."
                      value={editedContract?.fileUrl || ""}
                      onChange={(e) =>
                        setEditedContract((prev) => ({
                          ...prev,
                          fileUrl: e.target.value,
                        }))
                      }
                    />
                  )}
                </>
              ) : contract.fileUrl ? (
                <>
                  <label>File:</label>
                  <img
                    className="certificate-file-preview"
                    src={
                      contract.fileUrl.endsWith(".pdf")
                        ? "https://upload.wikimedia.org/wikipedia/commons/8/87/PDF_file_icon.svg"
                        : contract.fileUrl
                    }
                    alt="Ảnh hợp đồng"
                    onClick={() => window.open(contract.fileUrl, "_blank")}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png";
                    }}
                    style={{
                      width: "150px",
                      height: "auto",
                      objectFit: "cover",
                      cursor: "pointer",
                    }}
                  />
                </>
              ) : (
                <p>Không có file</p>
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

        {/* Action Buttons */}
        <div className="actions sticky-actions">
          {isEditing ? (
            <>
              <button className="btn btn-danger" onClick={handleCancelEdit}>
                <FontAwesomeIcon icon={faTimes} /> Hủy
              </button>
              {currentPermission?.USER_CONTRACT?.canUpdate ? (
                <button className="btn btn-primary" onClick={handleSave}>
                  <FontAwesomeIcon icon={faSave} /> Lưu
                </button>
              ) : (
                <>
                  {currentPermission?.USER_CONTRACT?.senRequest && (
                    <button className="btn btn-primary" onClick={handleSave}>
                      <FontAwesomeIcon icon={faPaperPlane} /> Gửi yêu cầu
                    </button>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              {(currentPermission?.USER_CONTRACT?.canUpdate ||
                currentPermission?.USER_CONTRACT?.canSendRequest) && (
                <button
                  className="btn btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  <FontAwesomeIcon icon={faEdit} /> Chỉnh sửa
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* START: Render modal tìm kiếm người dùng */}
      <UserSearchModal
        show={isUserSearchModalOpen}
        onClose={() => setIsUserSearchModalOpen(false)}
        onSelectUser={handleSelectUser}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      {/* END: Render modal tìm kiếm người dùng */}
    </div>
  );
}
