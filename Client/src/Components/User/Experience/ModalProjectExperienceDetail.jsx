import React, {
  useEffect,
  useState,
  useCallback,
  useContext,
  useMemo,
} from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faEdit,
  faSave,
  faBan,
  faCheck,
  faEye,
} from "@fortawesome/free-solid-svg-icons";
import CreatableSelect from "react-select/creatable";
import { toast } from "react-toastify";
import "./../../../Styles/Experience/Experience.css";
import { useNavigate } from "react-router-dom";
import ModalAddCategoryProject from "../../Category/Project/ModalAddCategoryProject";
import ModalAddCategoryCompany from "../../Category/Company/ModalAddCategoryCompany";

const ModalProjectExperienceDetail = ({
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
  const [projectCategories, setProjectCategories] = useState([]);
  const [companyCategories, setCompanyCategories] = useState([]);

  // State cho các modal tạo danh mục mới
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [newProjectNameTemp, setNewProjectNameTemp] = useState("");
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompanyNameTemp, setNewCompanyNameTemp] = useState("");

  const projectCategoryOptions = useMemo(
    () => projectCategories.map((c) => ({ value: c.id, label: c.projectName })),
    [projectCategories]
  );

  const companyCategoryOptions = useMemo(
    () =>
      companyCategories.map((c) => ({
        value: c.id,
        label: c.companyName || c.name,
      })),
    [companyCategories]
  );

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

  const handleApprove = async (status) => {
    let reason = "Thông tin hợp lệ, đã được xác minh.";
    if (status === "REJECTED") {
      const userReason = window.prompt("Vui lòng nhập lý do từ chối:", "");
      if (userReason === null) return;
      if (userReason.trim() === "") {
        toast.warn("Lý do từ chối không được để trống.");
        return;
      }
      reason = userReason.trim();
    } else {
      const confirmApprove = window.confirm(
        "Bạn có chắc muốn xác minh thông tin này?"
      );
      if (!confirmApprove) return;
    }

    setIsLoading(true);
    try {
      await axios.post(
        `${API_BACK}/api/approvals/process-verification`,
        {
          isApproved: status === "APPROVED",
          requestType: "VERIFY_PROJECT_PARTICIPATION",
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
      fetchDetailAndDropdowns();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDetailAndDropdowns = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [detailRes, projCatRes, compCatRes] = await Promise.all([
        axios.get(`${API_BACK}/users/${uidNow}/project-participations/${id}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/project-categories/all`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/company-categories/all`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      if (detailRes.data.success) {
        setExperienceDetail(detailRes.data.data);
        setEditedExperience(detailRes.data.data);
      }
      if (projCatRes.data) setProjectCategories(projCatRes.data.data || []);
      if (compCatRes.data) setCompanyCategories(compCatRes.data.data || []);
    } catch (err) {
      toast.error("Không thể tải chi tiết kinh nghiệm dự án.");
    } finally {
      setIsLoading(false);
    }
  }, [id, API_BACK, accessToken, uidNow]);

  useEffect(() => {
    if (show && id) {
      fetchDetailAndDropdowns();
    } else {
      setIsEditing(false);
      setExperienceDetail(null);
      setEditedExperience(null);
    }
  }, [show, id, fetchDetailAndDropdowns]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditedExperience((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (selectedOption, action) => {
    const { name } = action;
    const value = selectedOption ? selectedOption.value : null;
    const label = selectedOption ? selectedOption.label : null;

    if (name === "projectCategoryId") {
      setEditedExperience((prev) => ({
        ...prev,
        projectCategoryId: value,
        projectCategoryName: label,
      }));
    } else if (name === "workedForCompanyCategoryId") {
      setEditedExperience((prev) => ({
        ...prev,
        workedForCompanyCategoryId: value,
        workedForCompanyCategoryName: label,
      }));
    }
  };

  // Logic cho CreatableSelect Dự án
  const handleCreateProjectCategory = (inputValue) => {
    setNewProjectNameTemp(inputValue);
    setShowAddProjectModal(true);
  };
  const handleOpenAddProjectModal = () => {
    setNewProjectNameTemp(editedExperience.projectCategoryName || "");
    setShowAddProjectModal(true);
  };
  const handleNewProjectCreated = (newProject) => {
    fetchDetailAndDropdowns().then(() => {
      if (newProject && newProject.id && newProject.projectName) {
        handleSelectChange(
          { value: newProject.id, label: newProject.projectName },
          { name: "projectCategoryId" }
        );
      }
    });
    setShowAddProjectModal(false);
  };

  // Logic cho CreatableSelect Công ty
  const handleCreateCompanyCategory = (inputValue) => {
    setNewCompanyNameTemp(inputValue);
    setShowAddCompanyModal(true);
  };
  const handleOpenAddCompanyModal = () => {
    setNewCompanyNameTemp(editedExperience.workedForCompanyCategoryName || "");
    setShowAddCompanyModal(true);
  };
  const handleNewCompanyCreated = (newCompany) => {
    fetchDetailAndDropdowns().then(() => {
      if (newCompany && newCompany.id && newCompany.companyName) {
        handleSelectChange(
          { value: newCompany.id, label: newCompany.companyName },
          { name: "workedForCompanyCategoryId" }
        );
      }
    });
    setShowAddCompanyModal(false);
  };

  const handleSave = async () => {
    const confirmSave = window.confirm("Bạn có chắc muốn lưu các thay đổi?");
    if (!confirmSave) return;
    setIsLoading(true);

    let finalProjectCategoryId = editedExperience.projectCategoryId;
    let finalWorkedForCompanyCategoryId =
      editedExperience.workedForCompanyCategoryId;

    try {
      // Logic tạo dự án mới nếu cần
      if (
        editedExperience.projectCategoryName &&
        !editedExperience.projectCategoryId
      ) {
        const newProjectPayload = {
          projectName: editedExperience.projectCategoryName,
          description: "Tạo tự động từ modal chi tiết kinh nghiệm",
          constructionLevel: 0,
        };
        const newProjectRes = await axios.post(
          `${API_BACK}/project-categories`,
          newProjectPayload,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (newProjectRes.data?.success) {
          finalProjectCategoryId = newProjectRes.data.data.id;
          toast.success(
            `Đã tạo dự án "${editedExperience.projectCategoryName}" thành công.`
          );
        } else {
          toast.error("Không thể tạo dự án mới.");
          setIsLoading(false);
          return;
        }
      }

      // Logic tạo công ty mới nếu cần
      if (
        editedExperience.workedForCompanyCategoryName &&
        !editedExperience.workedForCompanyCategoryId
      ) {
        const existingCompany = companyCategories.find(
          (c) => c.companyName === editedExperience.workedForCompanyCategoryName
        );
        if (existingCompany) {
          finalWorkedForCompanyCategoryId = existingCompany.id;
        } else {
          const newCompanyPayload = {
            companyName: editedExperience.workedForCompanyCategoryName,
            contactPerson: "string", // Giá trị mặc định
            contactEmail: "string", // Giá trị mặc định
            contactPhone: "string", // Giá trị mặc định
            startDate: "2023-08-11", // Giá trị mặc định
            endDate: "2023-08-13", // Giá trị mặc định
          };
          const newCompanyRes = await axios.post(
            `${API_BACK}/company-categories`,
            newCompanyPayload,
            {
              headers: { Authorization: `Bearer ${accessToken}` },
            }
          );
          if (newCompanyRes.data?.success) {
            finalWorkedForCompanyCategoryId = newCompanyRes.data.data.id;
            toast.success(
              `Đã tạo công ty "${editedExperience.workedForCompanyCategoryName}" thành công.`
            );
          } else {
            toast.error("Không thể tạo công ty mới.");
            setIsLoading(false);
            return;
          }
        }
      }

      const finalPayload = {
        ...editedExperience,
        projectCategoryId: finalProjectCategoryId,
        workedForCompanyCategoryId: finalWorkedForCompanyCategoryId,
      };

      await axios.put(
        `${API_BACK}/users/${uidNow}/project-participations/${id}`,
        finalPayload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      setIsEditing(false);
      toast.success("Cập nhật thành công!");
      onSave?.();
      fetchDetailAndDropdowns();
    } catch (err) {
      toast.error(err.response?.data?.message || "Cập nhật thất bại.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedExperience(experienceDetail);
  };

  if (!show || !editedExperience || isLoading) {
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

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content fixed-layout"
          style={{ maxWidth: "900px", width: "95%" }}
        >
          <div className="modal-header">
            <h2 style={{ margin: 0 }}>Chi tiết kinh nghiệm dự án</h2>
            <button className="modal-close-btn" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div
            className="modal-body"
            style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}
          >
            {/* --- Cột Trái --- */}
            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Tên dự án (Snapshot):</label>
                {isEditing ? (
                  <input
                    name="projectNameSnapshot"
                    value={exp.projectNameSnapshot || ""}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="static-text">{exp.projectNameSnapshot}</p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Vai trò:</label>
                {isEditing ? (
                  <input
                    name="projectRole"
                    value={exp.projectRole || ""}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="static-text">{exp.projectRole}</p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Trách nhiệm:</label>
                {isEditing ? (
                  <textarea
                    name="responsibilities"
                    value={exp.responsibilities || ""}
                    onChange={handleChange}
                    rows={3}
                  />
                ) : (
                  <p className="static-text" style={{ whiteSpace: "pre-wrap" }}>
                    {exp.responsibilities || "Không có"}
                  </p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Thành tựu:</label>
                {isEditing ? (
                  <textarea
                    name="achievements"
                    value={exp.achievements || ""}
                    onChange={handleChange}
                    rows={3}
                  />
                ) : (
                  <p className="static-text" style={{ whiteSpace: "pre-wrap" }}>
                    {exp.achievements || "Không có"}
                  </p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Công nghệ sử dụng:</label>
                {isEditing ? (
                  <textarea
                    name="technologiesUsed"
                    value={exp.technologiesUsed || ""}
                    onChange={handleChange}
                    rows={3}
                  />
                ) : (
                  <p className="static-text" style={{ whiteSpace: "pre-wrap" }}>
                    {exp.technologiesUsed || "Không có"}
                  </p>
                )}
              </div>
            </div>

            {/* --- Cột Phải --- */}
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
                        Dự án:
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleOpenAddProjectModal}
                        style={{
                          padding: "5px 10px",
                          fontSize: "14px",
                          borderRadius: "4px",
                        }}
                      >
                        + Tạo dự án
                      </button>
                    </div>
                    <CreatableSelect
                      name="projectCategoryId"
                      options={projectCategoryOptions}
                      value={
                        projectCategoryOptions.find(
                          (opt) => opt.value === exp.projectCategoryId
                        ) ||
                        (exp.projectCategoryName
                          ? {
                              label: exp.projectCategoryName,
                              value: exp.projectCategoryName,
                            }
                          : null)
                      }
                      onChange={(option, action) =>
                        handleSelectChange(option, {
                          name: "projectCategoryId",
                        })
                      }
                      onCreateOption={handleCreateProjectCategory}
                      placeholder="Chọn hoặc nhập dự án..."
                      isClearable
                      formatCreateLabel={(inputValue) =>
                        `Tạo dự án mới: "${inputValue}"`
                      }
                    />
                  </>
                ) : (
                  <>
                    <label>Dự án:</label>
                    <p className="static-text">
                      {exp.projectCategoryName || "Không có"}
                    </p>
                  </>
                )}
              </div>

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
                        Thực hiện cho công ty:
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
                      name="workedForCompanyCategoryId"
                      options={companyCategoryOptions}
                      value={
                        companyCategoryOptions.find(
                          (opt) => opt.value === exp.workedForCompanyCategoryId
                        ) ||
                        (exp.workedForCompanyCategoryName
                          ? {
                              label: exp.workedForCompanyCategoryName,
                              value: exp.workedForCompanyCategoryName,
                            }
                          : null)
                      }
                      onChange={(option, action) =>
                        handleSelectChange(option, {
                          name: "workedForCompanyCategoryId",
                        })
                      }
                      onCreateOption={handleCreateCompanyCategory}
                      placeholder="Chọn hoặc nhập công ty..."
                      isClearable
                      formatCreateLabel={(inputValue) =>
                        `Tạo công ty mới: "${inputValue}"`
                      }
                    />
                  </>
                ) : (
                  <>
                    <label>Thực hiện cho công ty:</label>
                    <p className="static-text">
                      {exp.workedForCompanyCategoryName || "Không có"}
                    </p>
                  </>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Số lượng thành viên:</label>
                {isEditing ? (
                  <input
                    type="number"
                    name="teamSize"
                    value={exp.teamSize || 0}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="static-text">{exp.teamSize ?? "N/A"}</p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Ngày bắt đầu:</label>
                {isEditing ? (
                  <input
                    type="date"
                    name="startDate"
                    value={formatDateForInput(exp.startDate)}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="static-text">
                    {formatDateDisplay(exp.startDate)}
                  </p>
                )}
              </div>

              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Ngày kết thúc:</label>
                {isEditing ? (
                  <input
                    type="date"
                    name="endDate"
                    value={formatDateForInput(exp.endDate)}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="static-text">
                    {exp.endDate ? formatDateDisplay(exp.endDate) : "Hiện tại"}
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
                {currentPermission?.PROJECT_PARTICIPATION?.canApprove &&
                  exp.verificationStatus === "PENDING" && (
                    <>
                      <button
                        className="btn btn-success"
                        onClick={() => handleApprove("APPROVED")}
                      >
                        <FontAwesomeIcon icon={faCheck} /> Phê duyệt
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => handleApprove("REJECTED")}
                      >
                        <FontAwesomeIcon icon={faTimes} /> Từ chối
                      </button>
                    </>
                  )}
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    navigate(`/project/overview/${exp.projectCategoryId}`)
                  }
                >
                  <FontAwesomeIcon icon={faEye} /> Xem dự án
                </button>
                {(currentPermission?.PROJECT_PARTICIPATION?.canUpdate ||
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
      <ModalAddCategoryProject
        show={showAddProjectModal}
        onClose={() => setShowAddProjectModal(false)}
        onCreate={handleNewProjectCreated}
        API_BACK={API_BACK}
        accessToken={accessToken}
        initialProjectName={newProjectNameTemp}
      />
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

export default ModalProjectExperienceDetail;
