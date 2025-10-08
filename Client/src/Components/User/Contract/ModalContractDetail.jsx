import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBan,
  faSave,
  faEdit,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Select from "react-select";
import { use } from "react";
import { toast } from "react-toastify";
export default function ContractDetail({
  onClose,
  onSave,
  id,
  show,
  uid,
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
  const fetchContractDetail = async () => {
    try {
      const response = await axios.get(`${API_BACK}/contract/detail/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: { userId: uid, contractId: id },
      });
      setContractDetail(response.data.data);
      setEditedContract(response.data.data);
    } catch (error) {
      console.error("Error fetching contract detail:", error);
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

  const formatDate = (arr) => {
    if (!Array.isArray(arr)) return "Không có";
    const [y, m, d] = arr;
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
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

  const handleSave = async () => {
    const confirmSave = window.confirm("Bạn có chắc muốn lưu các thay đổi?");
    if (!confirmSave) return;

    try {
      if (file) {
        const formData = new FormData();

        // Thêm file
        formData.append("file", file);

        // Thêm các trường dữ liệu contract
        const dataToSend = {
          userId: Number(uid),
          contractId: id,
          companyId: editedContract.companyId,
          contractNo: editedContract.contractNo,
          contractType: editedContract.contractType,
          effectiveDate: formatDateForInput(editedContract.effectiveDate),
          expiryDate: formatDateForInput(editedContract.expiryDate),
          signDate: formatDateForInput(editedContract.signDate),
          fileUrl: fileMode === "link" ? editedContract.fileUrl : null,
        };

        formData.append("data", JSON.stringify(dataToSend));
        await axios.put(`${API_BACK}/contract/update`, formData, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "multipart/form-data",
          },
        });
      } else {
        // Trường hợp không có file — gửi JSON như hiện tại
        const formData = new FormData();
        const dataToSend = {
          userId: Number(uid),
          contractId: id,
          companyId: editedContract.companyId,
          contractNo: editedContract.contractNo,
          contractType: editedContract.contractType,
          effectiveDate: formatDateForInput(editedContract.effectiveDate),
          expiryDate: formatDateForInput(editedContract.expiryDate),
          signDate: formatDateForInput(editedContract.signDate),
          fileUrl: editedContract.fileUrl || null,
        };

        formData.append("data", JSON.stringify(dataToSend));
        await axios.put(`${API_BACK}/contract/update`, formData, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "multipart/form-data",
          },
        });
      }

      setIsEditing(false);
      onSave();
      toast.success("Cập nhật hợp đồng thành công.");
    } catch (error) {
      console.error("Lỗi khi lưu hợp đồng:", error);
      let errorMessage = "Lỗi hệ thống, không thể lưu hợp đồng."; // Default message

      if (error.response && error.response.data) {
        const responseData = error.response.data;
        errorMessage = responseData.message || "Đã xảy ra lỗi không xác định.";

        // Check for detailed validation errors
        if (
          responseData.data &&
          typeof responseData.data === "object" &&
          Object.keys(responseData.data).length > 0
        ) {
          const firstError = Object.values(responseData.data)[0];
          errorMessage += `: ${firstError}`;
        }
      } else if (error.message) {
        // Handle network errors or other non-server errors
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

            <div
              className={
                isEditing
                  ? "form-group input-select-option"
                  : "detail-group input-select-option"
              }
            >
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
                  <option value={"PART_TIME"}>Thời vụ</option>
                </select>
              ) : (
                <p className="static-text">
                  {contract.contractType === "PROBATION"
                    ? "Thử việc"
                    : contract.contractType === "OFFICIAL"
                    ? "Chính thức"
                    : "Thời vụ"}
                </p>
              )}
            </div>

            <div className={isEditing ? "form-group" : "detail-group"}>
              <label>Công ty:</label>
              {isEditing ? (
                <Select
                  name="companyId"
                  options={companyOptions}
                  value={
                    companyOptions.find(
                      (opt) => opt.label === contract.companyName
                    ) || null
                  }
                  onChange={(selectedOption) =>
                    setEditedContract((prev) => ({
                      ...prev,
                      companyId: selectedOption?.value || null,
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

            <div className="detail-group">
              <label>Chủ sở hữu:</label>
              <p className="static-text">
                {contract.userFullName || "Không có"}
              </p>
            </div>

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
                        accept=".pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .jpg, .jpeg, .png, .gif, .tiff, .rar, .zip"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          const fileSizeLimit = 10 * 1024 * 1024; // 10MB in bytes
                          if (file && file.size <= fileSizeLimit) {
                            setFile(file);
                          } else {
                            alert("File không được vượt quá 10MB");
                            e.target.value = null; // Clear the input field
                          }
                        }}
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
                <FontAwesomeIcon icon={faBan} />
                Hủy
              </button>
              {currentPermission?.USER_CONTRACT?.canUpdate ? (
                <button className="btn btn-primary" onClick={handleSave}>
                  <FontAwesomeIcon icon={faSave} />
                  Lưu
                </button>
              ) : (
                <>
                  {currentPermission?.USER_CONTRACT?.senRequest && (
                    <button className="btn btn-primary" onClick={handleSave}>
                      <FontAwesomeIcon icon={faPaperPlane} />
                      Gửi yêu cầu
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
                  <FontAwesomeIcon icon={faEdit} />
                  Chỉnh sửa
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
