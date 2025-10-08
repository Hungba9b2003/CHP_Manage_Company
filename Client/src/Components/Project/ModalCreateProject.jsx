import React, { useEffect, useState, useContext, useRef } from "react";
import axios from "axios";
import { AppContext } from "../../Context/AppContext";
import UserSearchModal from "../UserSearch";
import "../../Styles/Project/Project.css";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";

// Định nghĩa danh sách nguồn vốn cố định từ hình ảnh
const FIXED_FUNDING_SOURCES = [
  { value: "Tư nhân", label: "Tư nhân" },
  { value: "Nhà nước", label: "Nhà nước" },
  { value: "Nước ngoài", label: "Nước ngoài" },
  { value: "", label: "Không xác định" }, // Thêm option mặc định
];

// Định nghĩa danh sách loại dự án cố định từ hình ảnh
const FIXED_PROJECT_TYPES = [
  { value: "BIM", label: "BIM" },
  { value: "Cầu - Đường QT", label: "Cầu - Đường QT" },
  { value: "Cầu - Đường VN", label: "Cầu - Đường VN" },
  { value: "Xây dựng - Hạ tầng", label: "Xây dựng - Hạ tầng" },
  { value: "Kiến trúc - Quy hoạch", label: "Kiến trúc - Quy hoạch" },
  { value: "Kinh doanh", label: "Kinh doanh" },
  { value: "Nội bộ", label: "Nội bộ" },
  { value: "Khác", label: "Khác" },
];

const initialFormState = {
  name: "",
  description: "",
  projectManagerId: "",
  startDate: "",
  endDate: "",
  type: "",
  fundingSource: "",
  investorName: "string",
  departmentsId: "",
  companiesId: "",
  linkFolder: "",
  estimatedStartDate: "",
  estimatedEndDate: "",
  warrantyEndDate: "",
  parentId: null,
};

export default function ModalCreateProject({
  show,
  onClose,
  onAddSuccess,
  defaultCompanyId,
  defaultDepartmentId,
  parentId,
  parentProjectName,
}) {
  const { API_BACK, accessToken, handleZoomImage, currentPermission } =
    useContext(AppContext);

  const [form, setForm] = useState(initialFormState);
  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [modalSelectManager, setModalSelectManager] = useState(false);
  const [selectedManager, setSelectedManager] = useState(null);

  useEffect(() => {
    if (!show) {
      setForm(initialFormState);
      setSelectedManager(null);
      return;
    }

    const fetchDropdowns = async () => {
      try {
        setForm({
          ...initialFormState,
          parentId: parentId || null,
          companiesId: defaultCompanyId || "",
          departmentsId: defaultDepartmentId || "",
        });
        setSelectedManager(null);

        const [depRes, compRes] = await Promise.all([
          axios.get(`${API_BACK}/departments`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
          axios.get(`${API_BACK}/companies`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          }),
        ]);

        if (depRes.data.success)
          setDepartments(depRes.data.data.departments || []);
        if (compRes.data.success) {
          const raw = compRes.data.data;
          const list = Array.isArray(raw) ? raw : raw?.companies || [];
          setCompanies(list);
        }
      } catch (err) {
        console.error("Lỗi khi tải dropdowns:", err);
        const errorMessage =
          err?.response?.data?.message || "Lỗi khi tải dữ liệu cho dropdowns.";
        toast.error(errorMessage);
      }
    };

    fetchDropdowns();
  }, [
    show,
    API_BACK,
    accessToken,
    parentId,
    defaultCompanyId,
    defaultDepartmentId,
  ]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.type) {
      toast.warn("Tên và Loại dự án là bắt buộc");
      return;
    }

    const payload = {
      name: form.name,
      description: form.description,
      projectManagerId: form.projectManagerId
        ? parseInt(form.projectManagerId)
        : null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      type: form.type,
      fundingSource: form.fundingSource,
      investorName: form.investorName,
      departmentsId: form.departmentsId ? parseInt(form.departmentsId) : null,
      companiesId: form.companiesId ? parseInt(form.companiesId) : null,
      linkFolder: form.linkFolder,
      estimatedStartDate: form.estimatedStartDate || null,
      estimatedEndDate: form.estimatedEndDate || null,
      warrantyEndDate: form.warrantyEndDate || null,
    };

    if (form.parentId) {
      payload.parentId = form.parentId;
    }

    try {
      const res = await axios.post(`${API_BACK}/projects`, payload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (res.data?.success === true) {
        if (currentPermission?.PROJECT?.canApprove) {
          toast.success("Tạo dự án thành công!");
        } else {
          toast.info("Dự án đã được gửi đi chờ phê duyệt!");
        }
        onAddSuccess?.();
        onClose?.();
      } else {
        const message = res.data?.message || "Có lỗi xảy ra từ máy chủ";
        toast.error(message);
      }
    } catch (error) {
      console.error("Lỗi khi tạo dự án:", error);
      const errorData = error?.response?.data;
      let serverMessage = "Đã xảy ra lỗi khi tạo dự án.";
      if (errorData?.data && typeof errorData.data === "object") {
        const fieldErrors = Object.values(errorData.data);
        if (fieldErrors.length > 0) serverMessage = fieldErrors.join("\n");
      } else if (errorData?.message) {
        serverMessage = errorData.message;
      }
      toast.error(serverMessage);
    }
  };

  const selectedDept = departments.find(
    (d) => d.id === parseInt(form.departmentsId)
  );

  if (!show) return null;

  const modalTitle = parentProjectName
    ? `Tạo dự án con cho: "${parentProjectName}"`
    : "Tạo mới dự án";

  return createPortal(
    <div className="company-modal-overlay">
      <div className="company-modal-content">
        <button className="company-modal-close-btn" onClick={onClose}>
          <FontAwesomeIcon icon={faTimes} />
        </button>
        <h2 className="company-modal-title">{modalTitle}</h2>
        <div className="company-modal-body">
          <div className="company-modal-right">
            <div className="company-modal-row">
              <Field
                label="Tên dự án"
                name="name"
                value={form.name}
                onChange={handleChange}
                isRequired
                placeholder="Ví dụ: Dự án xây dựng cầu An Dương"
              />
            </div>
            <div className="company-modal-row">
              <Field
                label="Mô tả dự án"
                name="description"
                type="textarea"
                value={form.description}
                onChange={handleChange}
                placeholder="Nhập mô tả chi tiết về dự án..."
              />
            </div>
            <div className="company-modal-row">
              <div className="company-modal-field">
                <label>Công ty</label>
                <select
                  name="companiesId"
                  className="form-control"
                  value={form.companiesId}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn công ty --
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="company-modal-field">
                <label>
                  Quản lý dự án<span style={{ color: "red" }}>*</span>
                </label>
                <button
                  className={`btn-select-department-head ${
                    selectedManager ? "selected-user" : ""
                  }`}
                  type="button"
                  onClick={() => setModalSelectManager(true)}
                >
                  {selectedManager ? (
                    <>
                      <img
                        src={selectedManager.avatarUrl}
                        alt={selectedManager.fullName}
                        className="btn-select-avatar"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleZoomImage(selectedManager.avatarUrl);
                        }}
                      />
                      <span className="btn-select-name">
                        {selectedManager.fullName}
                      </span>
                    </>
                  ) : (
                    "Chọn quản lý"
                  )}
                </button>
              </div>
            </div>
            <div className="company-modal-row">
              <Field
                label="Ngày hết bảo hành"
                name="warrantyEndDate"
                type="date"
                value={form.warrantyEndDate}
                onChange={handleChange}
                placeholder="dd-mm-yyyy"
              />
              <div className="company-modal-field">
                <label>Bộ phận</label>
                <select
                  name="departmentsId"
                  className="form-control"
                  value={form.departmentsId}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn bộ phận --
                  </option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {selectedDept?.departmentHead && (
                  <div className="department-head-preview">
                    <label className="form-label">Giám đốc bộ phận:</label>
                    <div
                      className="selected-user"
                      onClick={() =>
                        handleZoomImage(selectedDept.departmentHead.avatarUrl)
                      }
                    >
                      <img
                        src={selectedDept.departmentHead.avatarUrl}
                        alt={selectedDept.departmentHead.fullName}
                        className="btn-select-avatar"
                      />
                      <span className="btn-select-name">
                        {selectedDept.departmentHead.fullName}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="company-modal-row">
              <div className="company-modal-field">
                <label>
                  Loại dự án<span style={{ color: "red" }}>*</span>
                </label>
                <select
                  name="type"
                  className="form-control"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn loại dự án --
                  </option>
                  {FIXED_PROJECT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="company-modal-field">
                <label>Nguồn vốn</label>
                <select
                  name="fundingSource"
                  className="form-control"
                  value={form.fundingSource}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn nguồn vốn --
                  </option>
                  {FIXED_FUNDING_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="company-modal-row">
              <Field
                label="Nhà đầu tư"
                name="investorName"
                value={form.investorName}
                onChange={handleChange}
                placeholder="Nhập tên nhà đầu tư"
              />
              <Field
                label="Link thư mục"
                name="linkFolder"
                value={form.linkFolder}
                onChange={handleChange}
                placeholder="Nhập đường dẫn thư mục"
              />
            </div>
            <div className="company-modal-row">
              <Field
                label="Ngày bắt đầu dự kiến"
                name="estimatedStartDate"
                type="date"
                value={form.estimatedStartDate}
                onChange={handleChange}
                placeholder="dd-mm-yyyy"
              />
              <Field
                label="Ngày kết thúc dự kiến"
                name="estimatedEndDate"
                type="date"
                value={form.estimatedEndDate}
                onChange={handleChange}
                placeholder="dd-mm-yyyy"
              />
            </div>
            <div className="company-modal-row">
              <Field
                label="Ngày bắt đầu"
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={handleChange}
                isRequired
                placeholder="dd-mm-yyyy"
              />
              <Field
                label="Ngày kết thúc"
                name="endDate"
                type="date"
                value={form.endDate}
                onChange={handleChange}
                isRequired
                placeholder="dd-mm-yyyy"
              />
            </div>
          </div>
        </div>
        <div className="company-modal-submit">
          <button onClick={handleSubmit}>Tạo</button>
        </div>

        <UserSearchModal
          show={modalSelectManager}
          onClose={() => setModalSelectManager(false)}
          API_BACK={API_BACK}
          accessToken={accessToken}
          onSelectUser={(user) => {
            setSelectedManager(user);
            setForm((prev) => ({ ...prev, projectManagerId: user.userId }));
          }}
        />
      </div>
    </div>,
    document.getElementById("modal-root")
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  disabled = false,
  isRequired = false,
  placeholder,
}) {
  const textareaRef = useRef(null);

  const handleTextareaChange = (e) => {
    // Gọi hàm onChange từ prop
    onChange(e);
    // Tự động điều chỉnh chiều cao của textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  };

  useEffect(() => {
    // Điều chỉnh chiều cao ban đầu khi component mount
    if (type === "textarea" && textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  }, [value, type]);

  if (type === "textarea") {
    return (
      <div className="company-modal-field">
        <label>
          {label}
          {isRequired && <span style={{ color: "red" }}>*</span>}
        </label>
        <textarea
          ref={textareaRef}
          name={name}
          value={value || ""}
          onChange={handleTextareaChange}
          disabled={disabled}
          style={{
            overflow: "auto",
            resize: "auto",
          }}
          onInput={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = e.target.scrollHeight + "px";
          }}
          className="form-control"
          placeholder={placeholder}
          rows={3} // Giá trị ban đầu, sẽ tự động co dãn
        />
      </div>
    );
  }

  return (
    <div className="company-modal-field">
      <label>
        {label}
        {isRequired && <span style={{ color: "red" }}>*</span>}
      </label>
      <input
        name={name}
        type={type}
        value={value || ""}
        onChange={onChange}
        disabled={disabled}
        className="form-control"
        placeholder={placeholder}
      />
    </div>
  );
}
