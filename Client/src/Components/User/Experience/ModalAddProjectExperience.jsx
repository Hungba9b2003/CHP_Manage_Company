import React, { useState, useEffect, useContext } from "react";
import axios from "axios";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import "./../../../Styles/Experience/Experience.css";

// Import các modal tạo danh mục
import ModalAddCategoryProject from "../../Category/Project/ModalAddCategoryProject";
import ModalAddCategoryCompany from "../../Category/Company/ModalAddCategoryCompany";

const ModalAddProjectExperience = ({ show, onClose, onSave, uidNow }) => {
  const { API_BACK, accessToken, userInfor } = useContext(AppContext);
  const initialFormState = {
    projectCategoryId: null,
    workedForCompanyCategoryId: null,
    projectRole: "",
    responsibilities: "",
    startDate: "",
    endDate: "",
    technologiesUsed: "",
    achievements: "",
    projectName: "",
    workedForCompanyName: "",
    teamSize: "",
  };

  const [form, setForm] = useState(initialFormState);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [projectOptions, setProjectOptions] = useState([]);

  // State cho các modal tạo danh mục mới
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [newProjectNameTemp, setNewProjectNameTemp] = useState("");
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompanyNameTemp, setNewCompanyNameTemp] = useState("");

  useEffect(() => {
    if (show) {
      setForm({ ...initialFormState, userId: userInfor?.userId || 0 });
      setSelectedProject(null);
      setSelectedCompany(null);
      fetchCompanyData();
      fetchProjectData();
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [show, userInfor]);

  const fetchCompanyData = async () => {
    try {
      const companyRes = await axios.get(`${API_BACK}/company-categories/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (companyRes.data?.success) {
        const formattedOptions = companyRes.data.data.map((company) => ({
          value: company.id,
          label: company.companyName || company.name,
        }));
        setCompanyOptions(formattedOptions);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách công ty:", err);
      toast.error("Không thể tải danh sách công ty.");
    }
  };

  const fetchProjectData = async () => {
    try {
      const res = await axios.get(`${API_BACK}/project-categories/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success && res.data.data) {
        setProjectOptions(
          res.data.data.map((project) => ({
            value: project.id,
            label: project.projectName,
          }))
        );
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách dự án:", error);
      toast.error("Không thể tải danh sách dự án.");
    }
  };

  const handleNormalChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Logic cho CreatableSelect Công ty
  const handleCompanySelectChange = (selectedOption) => {
    setSelectedCompany(selectedOption);
    setForm((prev) => ({
      ...prev,
      workedForCompanyCategoryId: selectedOption ? selectedOption.value : null,
      workedForCompanyName: selectedOption ? selectedOption.label : "",
    }));
  };
  const handleCreateCompanyOption = (inputValue) => {
    setNewCompanyNameTemp(inputValue);
    setShowAddCompanyModal(true);
  };
  const handleOpenAddCompanyModal = () => {
    setNewCompanyNameTemp(
      selectedCompany?.label || form.workedForCompanyName || ""
    );
    setShowAddCompanyModal(true);
  };
  const handleNewCompanyCreated = (newCompany) => {
    fetchCompanyData().then(() => {
      if (newCompany && newCompany.id && newCompany.companyName) {
        setSelectedCompany({
          value: newCompany.id,
          label: newCompany.companyName,
        });
        setForm((prev) => ({
          ...prev,
          workedForCompanyCategoryId: newCompany.id,
          workedForCompanyName: newCompany.companyName,
        }));
      }
    });
    setShowAddCompanyModal(false);
  };

  // Logic cho CreatableSelect Dự án
  const handleProjectSelectChange = (selectedOption) => {
    setSelectedProject(selectedOption);
    setForm((prev) => ({
      ...prev,
      projectCategoryId: selectedOption ? selectedOption.value : null,
      projectName: selectedOption ? selectedOption.label : "",
    }));
  };
  const handleCreateProjectOption = (inputValue) => {
    setNewProjectNameTemp(inputValue);
    setShowAddProjectModal(true);
  };
  const handleOpenAddProjectModal = () => {
    setNewProjectNameTemp(selectedProject?.label || form.projectName || "");
    setShowAddProjectModal(true);
  };
  const handleNewProjectCreated = (newProject) => {
    fetchProjectData().then(() => {
      if (newProject && newProject.id && newProject.projectName) {
        setSelectedProject({
          value: newProject.id,
          label: newProject.projectName,
        });
        setForm((prev) => ({
          ...prev,
          projectCategoryId: newProject.id,
          projectName: newProject.projectName,
        }));
      }
    });
    setShowAddProjectModal(false);
  };

  const handleSubmit = async () => {
    let finalProjectCategoryId = form.projectCategoryId;
    let finalWorkedForCompanyCategoryId = form.workedForCompanyCategoryId;

    // Logic tạo dự án mới nếu chưa tồn tại
    if (form.projectName && !form.projectCategoryId) {
      const existingProject = projectOptions.find(
        (p) => p.label === form.projectName
      );
      if (existingProject) {
        finalProjectCategoryId = existingProject.value;
      }
    }
    // Logic tạo công ty mới nếu chưa tồn tại
    if (form.workedForCompanyName && !form.workedForCompanyCategoryId) {
      const existingCompany = companyOptions.find(
        (c) => c.label === form.workedForCompanyName
      );
      if (existingCompany) {
        finalWorkedForCompanyCategoryId = existingCompany.value;
      }
    }

    const { startDate, endDate, projectRole, teamSize } = form;
    if (
      !finalProjectCategoryId ||
      !finalWorkedForCompanyCategoryId ||
      !projectRole ||
      !startDate
    ) {
      toast.error("Vui lòng điền các trường bắt buộc (*).");
      return;
    }

    if (endDate && startDate && endDate < startDate) {
      toast.error("Ngày kết thúc không được trước ngày bắt đầu.");
      return;
    }

    try {
      const payload = {
        ...form,
        projectCategoryId: parseInt(finalProjectCategoryId),
        workedForCompanyCategoryId: parseInt(finalWorkedForCompanyCategoryId),
        teamSize: teamSize ? parseInt(teamSize) : 0,
        endDate: endDate || null,
      };

      await axios.post(
        `${API_BACK}/users/${uidNow}/project-participations`,
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      toast.success("Thêm kinh nghiệm dự án thành công!");
      onSave?.();
      onClose();
    } catch (err) {
      console.error("Error creating project experience:", err);
      let errorMessage = "Đã xảy ra lỗi khi thêm kinh nghiệm.";
      const responseData = err.response?.data;
      if (responseData) {
        errorMessage = responseData.message || errorMessage;
        const validationErrors = responseData.data;
        if (
          validationErrors &&
          typeof validationData === "object" &&
          Object.keys(validationErrors).length > 0
        ) {
          const firstError = Object.values(validationErrors)[0];
          errorMessage += `: ${firstError}`;
        }
      }

      toast.error(errorMessage);
    }
  };

  if (!show) return null;

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "900px", width: "95%" }}
        >
          <div className="modal-header">
            <h2>Thêm kinh nghiệm dự án</h2>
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
              <div className="form-group">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Tên dự án (*):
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
                  value={selectedProject}
                  options={projectOptions}
                  onChange={handleProjectSelectChange}
                  onCreateOption={handleCreateProjectOption}
                  placeholder="Gõ để tìm kiếm hoặc tạo dự án..."
                  isClearable
                  formatCreateLabel={(inputValue) =>
                    `Tạo dự án mới: "${inputValue}"`
                  }
                />
              </div>

              <div className="form-group">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                  }}
                >
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Thực hiện cho công ty (*):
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
                  value={selectedCompany}
                  onChange={handleCompanySelectChange}
                  onCreateOption={handleCreateCompanyOption}
                  placeholder="Chọn hoặc tạo công ty..."
                  isClearable
                  isSearchable
                  formatCreateLabel={(inputValue) =>
                    `Tạo công ty mới: "${inputValue}"`
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Vai trò trong dự án (*):</label>
                <input
                  className="form-control"
                  type="text"
                  name="projectRole"
                  value={form.projectRole}
                  onChange={handleNormalChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Nhiệm vụ chính:</label>
                <textarea
                  className="form-control"
                  name="responsibilities"
                  value={form.responsibilities}
                  onChange={handleNormalChange}
                  rows={5}
                />
              </div>
            </div>

            {/* --- Cột Phải --- */}
            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className="form-group">
                <label className="form-label">Ngày bắt đầu (*):</label>
                <input
                  className="form-control"
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleNormalChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ngày kết thúc:</label>
                <input
                  className="form-control"
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleNormalChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Quy mô nhóm (số người):</label>
                <input
                  className="form-control"
                  type="number"
                  name="teamSize"
                  value={form.teamSize}
                  onChange={handleNormalChange}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Công nghệ sử dụng:</label>
                <textarea
                  className="form-control"
                  name="technologiesUsed"
                  value={form.technologiesUsed}
                  onChange={handleNormalChange}
                  rows={2}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Thành tựu đạt được:</label>
                <textarea
                  className="form-control"
                  name="achievements"
                  value={form.achievements}
                  onChange={handleNormalChange}
                  rows={2}
                />
              </div>
            </div>
          </div>

          <div className="actions">
            <button className="btn btn-danger" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} /> Hủy
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              <FontAwesomeIcon icon={faSave} /> Lưu
            </button>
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

export default ModalAddProjectExperience;
