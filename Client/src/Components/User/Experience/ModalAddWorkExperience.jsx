import React, { useEffect, useState } from "react";
import axios from "axios";
import CreatableSelect from "react-select/creatable";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faSave, faBan } from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Experience/Experience.css";
import { toast } from "react-toastify";
import ModalAddCategoryCompany from "../../Category/Company/ModalAddCategoryCompany";

const ModalAddWorkExperience = ({
  show,
  onClose,
  onSave,
  API_BACK,
  accessToken,
  userId,
}) => {
  const initialFormState = {
    positionTitle: "",
    jobDescription: "",
    startDate: "",
    endDate: "",
    isCurrentJob: false,
    achievements: "",
    companyName: "",
  };

  const [form, setForm] = useState(initialFormState);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);

  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompanyNameTemp, setNewCompanyNameTemp] = useState("");

  useEffect(() => {
    if (show) {
      fetchCompanyCategories();
      setForm(initialFormState);
      setSelectedCompany(null);
      document.body.style.overflow = "hidden";
    } else {
      setForm(initialFormState);
      setShowAddCompanyModal(false);
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [show]);

  const fetchCompanyCategories = async () => {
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
      }
    } catch (err) {
      toast.error("Không thể tải danh sách công ty.");
    }
  };

  const handleCompanySelect = (selectedOption) => {
    setSelectedCompany(selectedOption);
    setForm((prev) => ({
      ...prev,
      companyName: selectedOption ? selectedOption.label : "",
    }));
  };

  const handleCreateCompanyOption = (inputValue) => {
    setNewCompanyNameTemp(inputValue);
    setShowAddCompanyModal(true);
  };

  const handleNewCompanyCreated = (newCompany) => {
    fetchCompanyCategories().then(() => {
      if (newCompany && newCompany.id && newCompany.companyName) {
        const newOption = {
          value: newCompany.id,
          label: newCompany.companyName,
        };
        setSelectedCompany(newOption);
        setForm((prev) => ({
          ...prev,
          companyName: newCompany.companyName,
        }));
      }
    });
    setShowAddCompanyModal(false);
  };

  const handleOpenAddCompanyModal = () => {
    setNewCompanyNameTemp(selectedCompany?.label || form.companyName || "");
    setShowAddCompanyModal(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => {
      const newForm = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "isCurrentJob" && checked) {
        newForm.endDate = "";
      }
      return newForm;
    });
  };

  const handleSubmit = async () => {
    const existingCompany = companyOptions.find(
      (c) => c.label === form.companyName
    );

    if (form.companyName && !selectedCompany && !existingCompany) {
      toast.error("Vui lòng chọn hoặc tạo công ty mới.");
      return;
    }

    let finalCompanyId = selectedCompany?.value || null;

    if (!form.companyName || !form.positionTitle || !form.startDate) {
      toast.error("Vui lòng điền các trường bắt buộc (*).");
      return;
    }

    if (form.endDate && form.startDate && form.endDate < form.startDate) {
      toast.error("Ngày kết thúc không được trước ngày bắt đầu.");
      return;
    }

    try {
      const payload = {
        ...form,
        userId,
        companyNameSnapshot: form.companyName,
        companyCategoryId: finalCompanyId,
        endDate: form.isCurrentJob ? null : form.endDate || null,
      };

      const res = await axios.post(
        `${API_BACK}/users/${userId}/work-experiences`,
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (res.data.success) {
        toast.success("Thêm kinh nghiệm làm việc thành công!");
        onSave?.();
        onClose();
      } else {
        toast.error(res.data.message || "Không thể lưu kinh nghiệm làm việc.");
      }
    } catch (err) {
      console.error("Error creating work experience:", err);
      let errorMessage = "Đã xảy ra lỗi khi thêm kinh nghiệm.";
      const responseData = err.response?.data;
      if (responseData) {
        errorMessage = responseData.message || errorMessage;
        const validationErrors = responseData.data;
        if (
          validationErrors &&
          typeof validationErrors === "object" &&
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
            <h2>Thêm kinh nghiệm làm việc</h2>
            <button className="modal-close-btn" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div
            className="modal-body"
            style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}
          >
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
                    Tên công ty (*):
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
                  onChange={handleCompanySelect}
                  onCreateOption={handleCreateCompanyOption}
                  placeholder="Chọn hoặc nhập tên công ty..."
                  isClearable
                  isSearchable
                  formatCreateLabel={(inputValue) =>
                    `Tạo công ty mới: "${inputValue}"`
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Vị trí (*):</label>
                <input
                  className="form-control"
                  type="text"
                  name="positionTitle"
                  value={form.positionTitle}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mô tả công việc:</label>
                <textarea
                  className="form-control"
                  name="jobDescription"
                  value={form.jobDescription}
                  onChange={handleChange}
                  rows={4}
                />
              </div>
            </div>

            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className="form-group">
                <label className="form-label">Thành tựu:</label>
                <textarea
                  className="form-control"
                  name="achievements"
                  value={form.achievements}
                  onChange={handleChange}
                  rows={5}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Ngày bắt đầu (*):</label>
                <input
                  className="form-control"
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                />
              </div>

              <div
                className="form-group"
                style={{ visibility: form.isCurrentJob ? "hidden" : "visible" }}
              >
                <label className="form-label">Ngày kết thúc:</label>
                <input
                  className="form-control"
                  type="date"
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  disabled={form.isCurrentJob}
                />
              </div>

              <div className="form-group-inline">
                <label className="form-label">Đây là công việc hiện tại</label>
                <input
                  type="checkbox"
                  name="isCurrentJob"
                  checked={form.isCurrentJob}
                  onChange={handleChange}
                  style={{ width: "20px", height: "20px", marginLeft: "10px" }}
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

export default ModalAddWorkExperience;
