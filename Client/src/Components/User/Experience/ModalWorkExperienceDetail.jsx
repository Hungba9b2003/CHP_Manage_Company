import React, { useEffect, useState, useCallback, useContext } from "react";
import axios from "axios";
import CreatableSelect from "react-select/creatable";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faEdit,
  faSave,
  faBan,
  faCheck,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";
import "./../../../Styles/Experience/Experience.css";
import { useNavigate } from "react-router-dom";
import ModalAddCategoryCompany from "../../Category/Company/ModalAddCategoryCompany"; // Import modal tạo công ty

const ModalWorkExperienceDetail = ({
  id,
  show,
  onClose,
  onSave,
  uidNow,
  userInfor,
}) => {
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const navigate = useNavigate();
  const [experienceDetail, setExperienceDetail] = useState(null);
  const [editedExperience, setEditedExperience] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [companyOptions, setCompanyOptions] = useState([]);

  // Thêm state để quản lý modal tạo công ty mới
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompanyNameTemp, setNewCompanyNameTemp] = useState("");

  const handleApprove = async (status) => {
    let reason = "Thông tin hợp lệ, đã được xác minh.";

    if (status === "REJECTED") {
      const userReason = window.prompt("Vui lòng nhập lý do từ chối:", "");
      if (userReason === null) {
        return;
      }
      if (userReason.trim() === "") {
        toast.warn("Lý do từ chối không được để trống.");
        return;
      }
      reason = userReason.trim();
    } else {
      const confirmApprove = window.confirm(
        "Bạn có chắc muốn xác minh thông tin người dùng này?"
      );
      if (!confirmApprove) return;
    }

    setIsLoading(true);
    try {
      await axios.post(
        `${API_BACK}/api/approvals/process-verification`,
        {
          isApproved: status === "APPROVED",
          requestType: "VERIFY_WORK_EXPERIENCE",
          entityId: id,
          requesterId: Number(uidNow),
          reason: reason,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const successMessage =
        status === "APPROVED" ? "Xác minh thành công!" : "Từ chối thành công!";
      toast.success(successMessage);
      onSave();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDateForInput = (rawDate) => {
    if (!rawDate) return "";
    let dateToFormat = Array.isArray(rawDate)
      ? new Date(rawDate[0], rawDate[1] - 1, rawDate[2])
      : new Date(rawDate);
    if (isNaN(dateToFormat.getTime())) return "";
    return dateToFormat.toISOString().slice(0, 10);
  };

  const formatDateDisplay = (rawDate) => {
    if (!rawDate) return "Chưa có";
    const [yyyy, mm, dd] = Array.isArray(rawDate)
      ? rawDate
      : String(rawDate).slice(0, 10).split("-");
    return `${String(dd).padStart(2, "0")}/${String(mm).padStart(
      2,
      "0"
    )}/${yyyy}`;
  };

  const fetchCompanyCategories = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BACK}/company-categories/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        const formattedOptions = res.data.data.map((company) => ({
          value: company.id,
          label: company.companyName || company.name,
        }));
        setCompanyOptions(formattedOptions);
        return formattedOptions;
      }
      return [];
    } catch (err) {
      toast.error("Không thể tải danh sách công ty.");
      return [];
    }
  }, [API_BACK, accessToken]);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const detailRes = await axios.get(
        `${API_BACK}/users/${uidNow}/work-experiences/${id}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (detailRes.data.success) {
        const detail = detailRes.data.data;
        setExperienceDetail(detail);
        setEditedExperience({
          ...detail,
          startDate: formatDateForInput(detail.startDate),
          endDate: formatDateForInput(detail.endDate),
        });
      }
    } catch (err) {
      toast.error("Không thể tải chi tiết kinh nghiệm.");
    } finally {
      setIsLoading(false);
    }
  }, [id, API_BACK, accessToken, uidNow]);

  useEffect(() => {
    if (show && id) {
      fetchCompanyCategories().then(() => {
        fetchDetail();
      });
    } else {
      setIsEditing(false);
      setExperienceDetail(null);
      setEditedExperience(null);
    }
  }, [show, id, fetchDetail, fetchCompanyCategories]);

  const handleCompanySelectChange = (selectedOption) => {
    setEditedExperience((prev) => ({
      ...prev,
      companyCategoryId: selectedOption ? selectedOption.value : null,
      companyNameSnapshot: selectedOption ? selectedOption.label : null,
    }));
  };

  const handleCreateCompany = (inputValue) => {
    setNewCompanyNameTemp(inputValue);
    setShowAddCompanyModal(true);
  };

  const handleOpenAddCompanyModal = () => {
    setNewCompanyNameTemp(editedExperience.companyNameSnapshot || "");
    setShowAddCompanyModal(true);
  };

  // Hàm xử lý khi tạo công ty mới thành công từ modal popup
  const handleNewCompanyCreated = (newCompany) => {
    fetchCompanyCategories().then(() => {
      if (newCompany && newCompany.id && newCompany.companyName) {
        const newOption = {
          value: newCompany.id,
          label: newCompany.companyName,
        };
        handleCompanySelectChange(newOption);
      }
    });
    setShowAddCompanyModal(false);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditedExperience((prev) => {
      const newState = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "isCurrentJob" && checked) newState.endDate = "";
      return newState;
    });
  };

  const handleSave = async () => {
    let companyIdToSubmit = editedExperience.companyCategoryId;
    let companyNameSnapshotToSubmit = editedExperience.companyNameSnapshot;

    if (!companyNameSnapshotToSubmit) {
      toast.error("Vui lòng chọn hoặc nhập tên công ty.");
      return;
    }

    try {
      if (!companyIdToSubmit) {
        const existingCompany = companyOptions.find(
          (c) => c.label === companyNameSnapshotToSubmit
        );
        if (existingCompany) {
          companyIdToSubmit = existingCompany.value;
        } else {
          // Logic này sẽ không chạy vì đã có modal popup
          // Nhưng vẫn giữ lại để phòng trường hợp khác
          const newCompanyPayload = {
            companyName: companyNameSnapshotToSubmit,
            contactPerson: "string",
            contactEmail: "string",
            contactPhone: "string",
            startDate: "2023-08-11",
            endDate: "2023-08-13",
          };
          const res = await axios.post(
            `${API_BACK}/company-categories`,
            newCompanyPayload,
            {
              headers: { Authorization: `Bearer ${accessToken}` },
            }
          );
          if (res.data?.success) {
            companyIdToSubmit = res.data.data.id;
          } else {
            toast.error("Không thể tạo công ty mới.");
            return;
          }
        }
      }

      const bodyToSave = {
        ...editedExperience,
        companyNameSnapshot: companyNameSnapshotToSubmit,
        companyCategoryId: companyIdToSubmit,
        endDate: editedExperience.isCurrentJob
          ? null
          : editedExperience.endDate || null,
      };

      await axios.put(
        `${API_BACK}/users/${uidNow}/work-experiences/${id}`,
        bodyToSave,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setIsEditing(false);
      toast.success("Cập nhật thành công!");
      onSave?.();
      fetchDetail();
    } catch (err) {
      console.error("Error updating work experience:", err);
      let errorMessage = "Đã xảy ra lỗi khi cập nhật kinh nghiệm.";

      if (err.response && err.response.data) {
        const responseData = err.response.data;
        errorMessage = responseData.message || "Đã xảy ra lỗi không xác định.";

        if (
          responseData.data &&
          typeof responseData.data === "object" &&
          Object.keys(responseData.data).length > 0
        ) {
          const firstError = Object.values(responseData.data)[0];
          errorMessage += `: ${firstError}`;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      toast.error(errorMessage);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    if (experienceDetail) {
      setEditedExperience({
        ...experienceDetail,
        startDate: formatDateForInput(experienceDetail.startDate),
        endDate: formatDateForInput(experienceDetail.endDate),
      });
    }
  };

  if (!show || !experienceDetail || !editedExperience || isLoading) {
    return (
      <div className="modal-overlay">
        <div className="modal-content" style={{ maxWidth: "500px" }}>
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Đang tải thông tin...</p>
          </div>
        </div>
      </div>
    );
  }

  const exp = isEditing ? editedExperience : experienceDetail;
  const displayExp = experienceDetail;

  const selectedCompanyOption =
    companyOptions.find(
      (opt) => opt.value === editedExperience.companyCategoryId
    ) ||
    (editedExperience.companyNameSnapshot
      ? {
          label: editedExperience.companyNameSnapshot,
          value: editedExperience.companyNameSnapshot,
        }
      : null);

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "900px", width: "95%" }}
        >
          <div className="modal-header">
            <h2>Chi tiết kinh nghiệm làm việc</h2>
            <button className="modal-close-btn" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div
            className="modal-body"
            style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}
          >
            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className={isEditing ? "form-group" : "detail-group"}>
                {isEditing ? (
                  <>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <label className="form-label" style={{ marginBottom: 0 }}>
                        Tên công ty:
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleOpenAddCompanyModal}
                        style={{
                          padding: "5px 10px",
                          fontSize: "14px",
                          borderRadius: "4px",
                        }}
                      >
                        + Tạo công ty
                      </button>
                    </div>
                    <CreatableSelect
                      options={companyOptions}
                      value={selectedCompanyOption}
                      onChange={handleCompanySelectChange}
                      onCreateOption={handleCreateCompany}
                      placeholder="Chọn hoặc nhập tên công ty..."
                      isClearable
                      isSearchable
                      formatCreateLabel={(inputValue) =>
                        `Tạo công ty mới: "${inputValue}"`
                      }
                    />
                  </>
                ) : (
                  <>
                    <label>Tên công ty:</label>
                    <p className="static-text">
                      {displayExp.companyNameSnapshot}
                    </p>
                  </>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Vị trí:</label>
                {isEditing ? (
                  <input
                    name="positionTitle"
                    value={editedExperience?.positionTitle || ""}
                    onChange={handleInputChange}
                    className="form-control"
                  />
                ) : (
                  <p className="static-text">{displayExp.positionTitle}</p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Mô tả công việc:</label>
                {isEditing ? (
                  <textarea
                    name="jobDescription"
                    value={editedExperience?.jobDescription || ""}
                    onChange={handleInputChange}
                    rows={4}
                    className="form-control"
                  />
                ) : (
                  <p className="static-text" style={{ whiteSpace: "pre-wrap" }}>
                    {displayExp.jobDescription || "Không có"}
                  </p>
                )}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Thành tựu:</label>
                {isEditing ? (
                  <textarea
                    name="achievements"
                    value={editedExperience.achievements || ""}
                    onChange={handleInputChange}
                    rows={4}
                    className="form-control"
                  />
                ) : (
                  <p className="static-text" style={{ whiteSpace: "pre-wrap" }}>
                    {displayExp.achievements || "Không có"}
                  </p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Ngày bắt đầu:</label>
                {isEditing ? (
                  <input
                    type="date"
                    name="startDate"
                    value={editedExperience.startDate}
                    onChange={handleInputChange}
                    className="form-control"
                  />
                ) : (
                  <p className="static-text">
                    {formatDateDisplay(displayExp.startDate)}
                  </p>
                )}
              </div>

              <div
                className={isEditing ? "form-group" : "detail-group"}
                style={{
                  visibility:
                    (isEditing && editedExperience.isCurrentJob) ||
                    (!isEditing && displayExp.isCurrentJob)
                      ? "hidden"
                      : "visible",
                }}
              >
                <label>Ngày kết thúc:</label>
                {isEditing ? (
                  <input
                    type="date"
                    name="endDate"
                    value={editedExperience.endDate}
                    onChange={handleInputChange}
                    disabled={editedExperience.isCurrentJob}
                    className="form-control"
                  />
                ) : (
                  <p className="static-text">
                    {displayExp.endDate
                      ? formatDateDisplay(displayExp.endDate)
                      : "Hiện tại"}
                  </p>
                )}
              </div>

              <div className={isEditing ? "form-group-inline" : "detail-group"}>
                <label>Công việc hiện tại:</label>
                {isEditing ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      height: "38px",
                    }}
                  >
                    <input
                      type="checkbox"
                      name="isCurrentJob"
                      checked={!!editedExperience.isCurrentJob}
                      onChange={handleInputChange}
                      style={{ width: "20px", height: "20px", margin: "0" }}
                    />
                  </div>
                ) : (
                  <p className="static-text">
                    {displayExp.isCurrentJob ? "Có" : "Không"}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="actions">
            {isEditing ? (
              <>
                <button className="btn btn-danger" onClick={handleCancelEdit}>
                  <FontAwesomeIcon icon={faTimes} /> Hủy
                </button>
                <button className="btn btn-primary" onClick={handleSave}>
                  <FontAwesomeIcon icon={faSave} /> Lưu
                </button>
              </>
            ) : (
              <>
                {currentPermission?.WORK_EXPERIENCE?.canApprove &&
                  exp.verificationStatus === "PENDING" && (
                    <>
                      <button
                        className="btn btn-success"
                        onClick={() => handleApprove("APPROVED")}
                      >
                        <FontAwesomeIcon icon={faCheck} /> Xác minh
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleApprove("REJECTED")}
                      >
                        <FontAwesomeIcon icon={faTimes} /> Từ chối
                      </button>
                    </>
                  )}
                {(currentPermission?.WORK_EXPERIENCE?.canUpdate ||
                  userInfor?.userId === parseInt(uidNow)) && (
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
      </div>
      <ModalAddCategoryCompany
        show={showAddCompanyModal}
        onClose={() => setShowAddCompanyModal(false)}
        onCreate={handleNewCompanyCreated}
        API_BACK={API_BACK}
        accessToken={accessToken}
        initialCompanyName={newCompanyNameTemp}
      />
    </>
  );
};

export default ModalWorkExperienceDetail;
