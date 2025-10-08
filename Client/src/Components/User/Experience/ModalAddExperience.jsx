import React, { useState, useEffect, useContext, useRef } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons"; // faChevronDown might not be needed visually, but keep for consistency if desired
import CreatableSelect from "react-select/creatable"; // Import CreatableSelect
import { toast } from "react-toastify";
import "./../../../Styles/Experience/Experience.css";

const ModalAddExperience = ({ show, onClose, onSave }) => {
  const { API_BACK, accessToken, userInfor } = useContext(AppContext);
  const [formData, setFormData] = useState({
    userId: 0,
    projectCategoryId: "", // Will store the ID of an existing category
    workedForCompanyCategoryId: "",
    projectRole: "",
    responsibilities: "",
    startDate: "",
    endDate: "",
    technologiesUsed: "",
    achievements: "",
    projectName: "", // Will store the text typed or selected project name
    teamSize: 0,
    description: null,
    constructionLevel: null,
    projectType: null,
  });

  const [projectCategories, setProjectCategories] = useState([]);
  const [companyCategories, setCompanyCategories] = useState([]);
  // projectInputRef is no longer strictly needed for CreatableSelect,
  // but can be kept if you need to manually interact with it for specific styling/focus
  // const projectInputRef = useRef(null);

  useEffect(() => {
    if (userInfor?.userId) {
      setFormData((prev) => ({ ...prev, userId: userInfor.userId }));
    }
  }, [userInfor]);

  const fetchDropdownData = async () => {
    try {
      const [projectRes, companyRes] = await Promise.all([
        axios.get(`${API_BACK}/project-categories/all`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/company-categories`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      if (Array.isArray(projectRes.data)) {
        setProjectCategories(projectRes.data || []);
      } else if (
        projectRes.data.success &&
        Array.isArray(projectRes.data.data?.data)
      ) {
        setProjectCategories(projectRes.data.data.data || []);
      } else if (
        projectRes.data.success &&
        Array.isArray(projectRes.data.data)
      ) {
        setProjectCategories(projectRes.data.data || []);
      } else {
        console.warn(
          "Unexpected project categories data structure:",
          projectRes.data
        );
        setProjectCategories([]);
      }

      if (companyRes.data.success) {
        setCompanyCategories(companyRes.data.data?.data || []);
      } else {
        setCompanyCategories([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải dropdown:", err);
      setProjectCategories([]);
      setCompanyCategories([]);
    }
  };

  useEffect(() => {
    fetchDropdownData();
  }, [API_BACK, accessToken]);

  // Changed handleChange to handle CreatableSelect output
  const handleProjectNameChange = (newValue, actionMeta) => {
    if (
      actionMeta.action === "select-option" ||
      actionMeta.action === "create-option"
    ) {
      // If an existing option is selected or a new one is created
      setFormData((prev) => ({
        ...prev,
        projectName: newValue.label, // Set projectName to the label
        projectCategoryId: newValue.value || "", // Set projectCategoryId to the ID if it's an existing option
      }));
    } else if (actionMeta.action === "input-change") {
      // When user types in the input field
      setFormData((prev) => ({
        ...prev,
        projectName: newValue, // Update projectName with typed value
        projectCategoryId: "", // Clear projectCategoryId as it's a new or partial name
      }));
    } else if (actionMeta.action === "clear") {
      // When the input is cleared
      setFormData((prev) => ({
        ...prev,
        projectName: "",
        projectCategoryId: "",
      }));
    }
  };

  // Generic handleChange for other form fields
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    try {
      let finalProjectCategoryId = formData.projectCategoryId;
      const typedProjectName = formData.projectName.trim();

      if (!typedProjectName) {
        toast.error("Vui lòng nhập tên dự án.");
        return;
      }

      // Check if the typed/selected project name exists in the fetched categories
      const existingProject = projectCategories.find(
        (cat) => cat.projectName === typedProjectName
      );

      if (existingProject) {
        finalProjectCategoryId = existingProject.id;
      } else {
        // If it's a new name, create a new project category
        try {
          const newCategoryRes = await axios.post(
            `${API_BACK}/project-categories`,
            {
              projectName: typedProjectName,
              description: formData.description, // These fields might be null if not collected
              constructionLevel: formData.constructionLevel,
              projectType: formData.projectType,
            },
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            }
          );
          if (
            newCategoryRes.data.success &&
            typeof newCategoryRes.data.data === "number"
          ) {
            finalProjectCategoryId = newCategoryRes.data.data;
            await fetchDropdownData(); // Re-fetch to update categories list
          } else {
            throw new Error(
              newCategoryRes.data.message ||
                "Phản hồi tạo danh mục dự án mới không hợp lệ hoặc thiếu ID."
            );
          }
        } catch (createErr) {
          console.error("Lỗi khi tạo danh mục dự án mới:", createErr);
          toast.error("Không thể tạo danh mục dự án mới. Vui lòng thử lại.");
          return;
        }
      }

      if (
        finalProjectCategoryId === "" ||
        isNaN(parseInt(finalProjectCategoryId))
      ) {
        toast.error(
          "Không thể xác định ID dự án hợp lệ. Vui lòng kiểm tra lại."
        );
        return;
      }
      if (
        !formData.workedForCompanyCategoryId ||
        isNaN(parseInt(formData.workedForCompanyCategoryId))
      ) {
        toast.error("Vui lòng chọn công ty.");
        return;
      }

      const dataToSend = {
        userId: formData.userId,
        projectCategoryId: parseInt(finalProjectCategoryId), // Always send the ID
        workedForCompanyCategoryId: parseInt(
          formData.workedForCompanyCategoryId
        ),
        projectNameSnapshot: typedProjectName, // Send the snapshot of the name for historical record
        projectRole: formData.projectRole,
        responsibilities: formData.responsibilities,
        technologiesUsed: formData.technologiesUsed,
        achievements: formData.achievements,
        teamSize: parseInt(formData.teamSize),
      };

      if (formData.startDate) {
        dataToSend.startDate = formData.startDate.split("-").map(Number);
      } else {
        dataToSend.startDate = null;
      }
      if (formData.endDate) {
        dataToSend.endDate = formData.endDate.split("-").map(Number);
      } else {
        dataToSend.endDate = null;
      }

      // Add optional fields if they exist and are not null
      if (formData.description) dataToSend.description = formData.description;
      if (formData.constructionLevel)
        dataToSend.constructionLevel = formData.constructionLevel;
      if (formData.projectType) dataToSend.projectType = formData.projectType;

      await axios.post(`${API_BACK}/project-participations`, dataToSend, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      toast.success("Tạo kinh nghiệm dự án thành công!");
      onSave();
    } catch (err) {
      console.error("Lỗi khi tạo kinh nghiệm dự án:", err);
      toast.error(
        "Không thể tạo kinh nghiệm dự án. Lỗi: " +
          (err.response?.data?.message || err.message || "Lỗi không xác định.")
      );
    }
  };

  if (!show) return null;

  // Prepare options for CreatableSelect
  const projectOptions = projectCategories.map((item) => ({
    value: item.id,
    label: item.projectName,
  }));

  // Determine the current value for CreatableSelect
  const currentProjectValue = formData.projectName
    ? {
        value: formData.projectCategoryId,
        label: formData.projectName,
      }
    : null;

  return (
    <div className="modal-overlay">
      <div className="modal-content modal-content-compact">
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Thêm kinh nghiệm dự án</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label>Dự án:</label>
            <CreatableSelect
              isClearable
              onChange={handleProjectNameChange} // Use the specific handler for CreatableSelect
              options={projectOptions}
              value={currentProjectValue} // Set the current value
              placeholder="Gõ hoặc chọn dự án"
              // No need for 'name' prop on CreatableSelect for direct form binding
              // Instead, handle change manually and update projectName and projectCategoryId
            />
          </div>

          <div className="form-group">
            <label>Công ty:</label>
            <select
              name="workedForCompanyCategoryId"
              value={formData.workedForCompanyCategoryId}
              onChange={handleChange}
              className="form-control"
            >
              <option value="" disabled hidden>
                -- Chọn công ty --
              </option>
              {companyCategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.companyName || item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Vai trò:</label>
            <input
              type="text"
              name="projectRole"
              value={formData.projectRole}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Nhiệm vụ:</label>
            <textarea
              name="responsibilities"
              value={formData.responsibilities}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Ngày bắt đầu:</label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Ngày kết thúc:</label>
            <input
              type="date"
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Kỹ thuật/Công cụ sử dụng:</label>
            <input
              type="text"
              name="technologiesUsed"
              value={formData.technologiesUsed}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Thành tựu đạt được:</label>
            <textarea
              name="achievements"
              value={formData.achievements}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="actions">
          <button className="btn btn-danger" onClick={onClose}>
            Hủy
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModalAddExperience;
