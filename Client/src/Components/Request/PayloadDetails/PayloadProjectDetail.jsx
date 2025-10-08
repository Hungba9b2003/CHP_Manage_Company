// src/Components/Request/PayloadDetails/PayloadProjectDetail.jsx
import React, { useState, useEffect, useCallback, memo, useImperativeHandle } from "react";
import axios from "axios";
import UserSearchModal from "../../UserSearch";
import CreatableSelect from 'react-select/creatable'; // Import CreatableSelect

import defaultImage from '../../../assets/user/avatar/imageDefault.jpg';
import { toast } from "react-toastify";

const Field = memo(({ label, name, value, onChange, type = "text", readOnly = false, isRequired = false, displayValue = null, children }) => {
  const inputType = type === "date" ? "date" : type;
  const displayedVal = displayValue !== null ? displayValue : (value !== null && value !== undefined && value !== "" ? String(value) : "—");

  return (
    <div className="form-group">
      <label className="form-label">
        {label}:
        {isRequired && <span style={{ color: "red" }}>*</span>}
      </label>
      {readOnly ? (
        type === "select" ? (
          <p className="form-static">{displayValue}</p>
        ) : (
          <p className="form-static">{displayedVal}</p>
        )
      ) : (
        type === "textarea" ? (
          <textarea
            className="form-control"
            name={name}
            value={value || ""}
            onChange={onChange}
            rows={3}
            style={{ overflow: "hidden", resize: "vertical" }}
          />
        ) : type === "select" ? (
          <select name={name} className="form-control" value={value || ""} onChange={onChange}>
            {children}
          </select>
        ) : (
          <input
            type={inputType}
            className="form-control"
            name={name}
            value={type === "date" && value ? value.slice(0, 10) : value || ""}
            onChange={onChange}
          />
        )
      )}
    </div>
  );
});

const PayloadProjectDetail = React.forwardRef(({
  id,
  API_BACK,
  accessToken,
  initialPayload,
  isEditing,
  onSaveSuccess,
}, ref) => {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedProjectManagerUser, setSelectedProjectManagerUser] = useState(null);
  const [showProjectManagerSearch, setShowProjectManagerSearch] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [projectTypes, setProjectTypes] = useState([]); // State cho danh sách loại dự án
  const [selectedProjectType, setSelectedProjectType] = useState(null); // State cho CreatableSelect
  const defaultLogoPath = defaultImage;

  const handleZoomImage = useCallback((imageUrl) => {
    if (imageUrl) window.open(imageUrl, '_blank');
  }, []);

  const fetchUserNameById = useCallback(async (userId) => {
    if (!userId) return null;
    try {
      const res = await axios.get(`${API_BACK}/users/${userId}/info`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success && res.data.data) {
        return {
          userId: res.data.data.userId,
          fullName: `${res.data.data.firstName} ${res.data.data.lastName}`,
          avatarUrl: res.data.data.avatarUrl
        };
      }
      return null;
    } catch (err) {
      console.error(`Lỗi khi lấy thông tin người dùng ${userId}:`, err);
      return null;
    }
  }, [API_BACK, accessToken]);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [depRes, compRes, projTypeRes] = await Promise.all([
        axios.get(`${API_BACK}/departments`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/companies`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/project-categories/all`, { // Lấy danh sách loại dự án
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);
      if (depRes.data.success) setDepartments(depRes.data.data.departments || []);
      if (compRes.data.success) {
        const raw = compRes.data.data;
        const list = Array.isArray(raw) ? raw : raw?.companies || [];
        setCompanies(list);
      }
      if (projTypeRes.data.success) {
        setProjectTypes(projTypeRes.data.data.map(item => ({
          value: item.id,
          label: item.projectName
        })));
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách dropdown:", err);
    }
  }, [API_BACK, accessToken]);

  const formatDateDisplay = (raw) => {
    if (!raw) return "—";
    let yyyy, mm, dd;
    if (Array.isArray(raw) && raw.length >= 3) {
      [yyyy, mm, dd] = raw;
    } else if (typeof raw === "string" && raw.includes("-")) {
      [yyyy, mm, dd] = raw.slice(0, 10).split("-");
    } else {
      return "—";
    }
    return `${String(dd).padStart(2, "0")}/${String(mm).padStart(2, "0")}/${yyyy}`;
  };

  const parseDateToArray = (dateString) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return [year, month, day];
  };

  useEffect(() => {
    fetchDropdowns();
    let parsedPayload = {};
    try {
      if (typeof initialPayload === 'string') {
        parsedPayload = JSON.parse(initialPayload);
      } else if (typeof initialPayload === 'object') {
        parsedPayload = initialPayload;
      }
    } catch (e) {
      console.warn("Payload is not valid JSON string or object.");
    }

    setForm({
      payload_project_name: parsedPayload.name || "",
      payload_project_type: parsedPayload.type || "",
      payload_project_endDate: parsedPayload.endDate ? `${parsedPayload.endDate[0]}-${String(parsedPayload.endDate[1]).padStart(2, "0")}-${String(parsedPayload.endDate[2]).padStart(2, "0")}` : "",
      payload_project_startDate: parsedPayload.startDate ? `${parsedPayload.startDate[0]}-${String(parsedPayload.startDate[1]).padStart(2, "0")}-${String(parsedPayload.startDate[2]).padStart(2, "0")}` : "",
      payload_project_linkFolder: parsedPayload.linkFolder || "",
      payload_project_companiesId: parsedPayload.companiesId ? String(parsedPayload.companiesId) : "",
      payload_project_description: parsedPayload.description || "",
      payload_project_investorName: parsedPayload.investorName || "",
      payload_project_departmentsId: parsedPayload.departmentsId ? String(parsedPayload.departmentsId) : "",
      payload_project_fundingSource: parsedPayload.fundingSource || "",
      payload_project_warrantyEndDate: parsedPayload.warrantyEndDate ? `${parsedPayload.warrantyEndDate[0]}-${String(parsedPayload.warrantyEndDate[1]).padStart(2, "0")}-${String(parsedPayload.warrantyEndDate[2]).padStart(2, "0")}` : "",
      payload_project_estimatedEndDate: parsedPayload.estimatedEndDate ? `${parsedPayload.estimatedEndDate[0]}-${String(parsedPayload.estimatedEndDate[1]).padStart(2, "0")}-${String(parsedPayload.estimatedEndDate[2]).padStart(2, "0")}` : "",
      payload_project_projectManagerId: parsedPayload.projectManagerId ? String(parsedPayload.projectManagerId) : "",
      payload_project_estimatedStartDate: parsedPayload.estimatedStartDate ? `${parsedPayload.estimatedStartDate[0]}-${String(parsedPayload.estimatedStartDate[1]).padStart(2, "0")}-${String(parsedPayload.estimatedStartDate[2]).padStart(2, "0")}` : "",
    });

    const setManagerInfo = async () => {
      if (parsedPayload.projectManager) {
        setSelectedProjectManagerUser(parsedPayload.projectManager);
      } else if (parsedPayload.projectManagerId) {
        const user = await fetchUserNameById(parsedPayload.projectManagerId);
        setSelectedProjectManagerUser(user);
      } else {
        setSelectedProjectManagerUser(null);
      }
    };
    setManagerInfo();
    
    // Khởi tạo CreatableSelect
    setSelectedProjectType(
      projectTypes.find(opt => opt.label === parsedPayload.type) ||
      (parsedPayload.type ? { label: parsedPayload.type, value: parsedPayload.type } : null)
    );
  }, [initialPayload, fetchUserNameById, fetchDropdowns, projectTypes]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };
  
  const handleProjectTypeChange = (selectedOption) => {
    setSelectedProjectType(selectedOption);
    setForm(prev => ({
        ...prev,
        payload_project_type: selectedOption ? selectedOption.label : '',
    }));
  };
  
  const handleCreateProjectType = (inputValue) => {
    setSelectedProjectType({ value: inputValue, label: inputValue });
    setForm(prev => ({
        ...prev,
        payload_project_type: inputValue,
    }));
  };

  const getCompanyName = (id) => companies.find(c => String(c.id) === String(id))?.name || "—";
  const getDepartmentName = (id) => departments.find(d => String(d.id) === String(id))?.name || "—";

  useImperativeHandle(ref, () => ({
    handleSave: async () => {
      setLoading(true);
      try {
        let projectTypeToSave = form.payload_project_type;
        const existingProjectType = projectTypes.find(p => p.label === form.payload_project_type);

        if (!existingProjectType && form.payload_project_type) {
          const newProjectTypePayload = {
            projectName: form.payload_project_type,
            description: "Tạo tự động từ modal phê duyệt",
            constructionLevel: 0
          };
          const newProjectTypeRes = await axios.post(`${API_BACK}/project-categories`, newProjectTypePayload, {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          if (newProjectTypeRes.data.success) {
            projectTypeToSave = newProjectTypeRes.data.data.id;
          } else {
            toast.error("Không thể tạo loại dự án mới.");
            setLoading(false);
            return;
          }
        }
        
        const payloadObject = {
          name: form.payload_project_name,
          description: form.payload_project_description,
          projectManager: selectedProjectManagerUser ? selectedProjectManagerUser : null,
          projectManagerId: selectedProjectManagerUser ? selectedProjectManagerUser.userId : null,
          startDate: form.payload_project_startDate ? parseDateToArray(form.payload_project_startDate) : null,
          endDate: form.payload_project_endDate ? parseDateToArray(form.payload_project_endDate) : null,
          type: projectTypeToSave, // Sử dụng giá trị đã xử lý
          fundingSource: form.payload_project_fundingSource,
          investorName: form.payload_project_investorName,
          departmentsId: form.payload_project_departmentsId ? Number(form.payload_project_departmentsId) : null,
          companiesId: form.payload_project_companiesId ? Number(form.payload_project_companiesId) : null,
          linkFolder: form.payload_project_linkFolder,
          estimatedStartDate: form.payload_project_estimatedStartDate ? parseDateToArray(form.payload_project_estimatedStartDate) : null,
          estimatedEndDate: form.payload_project_estimatedEndDate ? parseDateToArray(form.payload_project_estimatedEndDate) : null,
          warrantyEndDate: form.payload_project_warrantyEndDate ? parseDateToArray(form.payload_project_warrantyEndDate) : null,
          // BỎ: parentId
        };

        const payloadJsonString = JSON.stringify(payloadObject);
        const updateData = { payload: payloadJsonString };

        await axios.put(`${API_BACK}/api/approvals/${id}`, updateData, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        toast.success("Cập nhật yêu cầu thành công!");
        onSaveSuccess?.();
      } catch (err) {
        console.error("Lỗi khi lưu yêu cầu:", err);
        toast.error("Đã xảy ra lỗi khi lưu yêu cầu. Vui lòng thử lại.");
        throw err;
      } finally {
        setLoading(false);
      }
    },
    handleCancelEdit: async () => {
      let parsedPayload = {};
      try {
        if (typeof initialPayload === 'string') {
          parsedPayload = JSON.parse(initialPayload);
        } else if (typeof initialPayload === 'object') {
          parsedPayload = initialPayload;
        }
      } catch (e) {
        console.warn("Original payload not valid JSON.");
      }
      setForm({
        payload_project_name: parsedPayload.name || "",
        payload_project_type: parsedPayload.type || "",
        payload_project_endDate: parsedPayload.endDate ? `${parsedPayload.endDate[0]}-${String(parsedPayload.endDate[1]).padStart(2, "0")}-${String(parsedPayload.endDate[2]).padStart(2, "0")}` : "",
        payload_project_startDate: parsedPayload.startDate ? `${parsedPayload.startDate[0]}-${String(parsedPayload.startDate[1]).padStart(2, "0")}-${String(parsedPayload.startDate[2]).padStart(2, "0")}` : "",
        payload_project_linkFolder: parsedPayload.linkFolder || "",
        payload_project_companiesId: parsedPayload.companiesId ? String(parsedPayload.companiesId) : "",
        payload_project_description: parsedPayload.description || "",
        payload_project_investorName: parsedPayload.investorName || "",
        payload_project_departmentsId: parsedPayload.departmentsId ? String(parsedPayload.departmentsId) : "",
        payload_project_fundingSource: parsedPayload.fundingSource || "",
        payload_project_warrantyEndDate: parsedPayload.warrantyEndDate ? `${parsedPayload.warrantyEndDate[0]}-${String(parsedPayload.warrantyEndDate[1]).padStart(2, "0")}-${String(parsedPayload.warrantyEndDate[2]).padStart(2, "0")}` : "",
        payload_project_estimatedEndDate: parsedPayload.estimatedEndDate ? `${parsedPayload.estimatedEndDate[0]}-${String(parsedPayload.estimatedEndDate[1]).padStart(2, "0")}-${String(parsedPayload.estimatedEndDate[2]).padStart(2, "0")}` : "",
        payload_project_projectManagerId: parsedPayload.projectManagerId ? String(parsedPayload.projectManagerId) : "",
        payload_project_estimatedStartDate: parsedPayload.estimatedStartDate ? `${parsedPayload.estimatedStartDate[0]}-${String(parsedPayload.estimatedStartDate[1]).padStart(2, "0")}-${String(parsedPayload.estimatedStartDate[2]).padStart(2, "0")}` : "",
      });
      const setManagerInfo = async () => {
        if (parsedPayload.projectManager) {
          setSelectedProjectManagerUser(parsedPayload.projectManager);
        } else if (parsedPayload.projectManagerId) {
          const user = await fetchUserNameById(parsedPayload.projectManagerId);
          setSelectedProjectManagerUser(user);
        } else {
          setSelectedProjectManagerUser(null);
        }
      };
      await setManagerInfo();
      setShowProjectManagerSearch(false);
      setSelectedProjectType(
        projectTypes.find(opt => opt.label === parsedPayload.type) ||
        (parsedPayload.type ? { label: parsedPayload.type, value: parsedPayload.type } : null)
      );
    }
  }));

  const renderUserSelectionField = (label, selectedUser) => (
    <div className="form-group">
      <label className="form-label">{label}:</label>
      {isEditing ? (
        <button
          className={`btn-select-department-head ${selectedUser ? "selected-user" : ""}`}
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowProjectManagerSearch(true);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            padding: '8px 12px',
            fontSize: '1rem',
            lineHeight: '1.5',
            color: '#495057',
            backgroundColor: '#fff',
            border: '1px solid #ced4da',
            borderRadius: '0.25rem',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          {selectedUser ? (
            <>
              <img
                src={selectedUser.avatarUrl || defaultLogoPath}
                alt={selectedUser.fullName}
                className="btn-select-avatar"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomImage(selectedUser.avatarUrl || defaultLogoPath);
                }}
              />
              <span className="btn-select-name">{selectedUser.fullName}</span>
            </>
          ) : (
            <span style={{ color: '#6c757d' }}>{`Chọn ${label.toLowerCase()}`}</span>
          )}
        </button>
      ) : (
        <div
          className="form-static-input-like"
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            padding: '8px 12px',
            fontSize: '1rem',
            lineHeight: '1.5',
            backgroundColor: '#fff',
            border: '1px solid #ced4da',
            borderRadius: '0.25rem',
            color: selectedUser ? '#495057' : '#6c757d',
          }}
        >
          {selectedUser ? (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img
                src={selectedUser.avatarUrl || defaultLogoPath}
                alt={selectedUser.fullName}
                style={{ width: '24px', height: '24px', borderRadius: '50%', marginRight: '8px', objectFit: 'cover' }}
              />
              <span>{selectedUser.fullName}</span>
            </div>
          ) : (
            <span>—</span>
          )}
        </div>
      )}

      <UserSearchModal
        show={showProjectManagerSearch}
        onClose={() => setShowProjectManagerSearch(false)}
        API_BACK={API_BACK}
        accessToken={accessToken}
        onSelectUser={(user) => {
          setSelectedProjectManagerUser(user);
          setForm((prev) => ({ ...prev, payload_project_projectManagerId: user.userId }));
          setShowProjectManagerSearch(false);
        }}
      />
    </div>
  );

  return (
    <div className="modal-payload-box-wrapper">
      <h4 className="payload-box-title">Chi tiết dự án</h4>
      <div className="payload-fields-container project-detail-grid">
        <Field label="Tên dự án" name="payload_project_name" value={form.payload_project_name} onChange={handleChange} readOnly={!isEditing} />
        <div className="form-group">
          <label className="form-label">Loại dự án:</label>
          {isEditing ? (
            <CreatableSelect
              options={projectTypes}
              value={selectedProjectType}
              onChange={handleProjectTypeChange}
              onCreateOption={handleCreateProjectType}
              placeholder="Chọn hoặc nhập loại dự án"
              isClearable
              formatCreateLabel={(inputValue) => `Tạo loại dự án mới: "${inputValue}"`}
            />
          ) : (
            <p className="form-static">{form.payload_project_type || '—'}</p>
          )}
        </div>
        <Field label="Ngày kết thúc" name="payload_project_endDate" type="date" value={form.payload_project_endDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_project_endDate))} />
        {/* Đã bỏ trường ID cha */}
        <Field label="Ngày bắt đầu" name="payload_project_startDate" type="date" value={form.payload_project_startDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_project_startDate))} />
        <Field label="Link thư mục" name="payload_project_linkFolder" value={form.payload_project_linkFolder} onChange={handleChange} readOnly={!isEditing} />
        <Field
          label="Công ty"
          name="payload_project_companiesId"
          value={form.payload_project_companiesId}
          onChange={handleChange}
          readOnly={!isEditing}
          type="select"
          displayValue={getCompanyName(form.payload_project_companiesId)}
        >
          <option value="" disabled>-- Chọn công ty --</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Field>
        <Field label="Mô tả dự án" name="payload_project_description" value={form.payload_project_description} onChange={handleChange} readOnly={!isEditing} type="textarea" />
        <Field label="Tên nhà đầu tư" name="payload_project_investorName" value={form.payload_project_investorName} onChange={handleChange} readOnly={!isEditing} />
        <Field
          label="Phòng bộ phận"
          name="payload_project_departmentsId"
          value={form.payload_project_departmentsId}
          onChange={handleChange}
          readOnly={!isEditing}
          type="select"
          displayValue={getDepartmentName(form.payload_project_departmentsId)}
        >
          <option value="" disabled>-- Chọn bộ phận --</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Field>
        <Field label="Nguồn tài trợ" name="payload_project_fundingSource" value={form.payload_project_fundingSource} onChange={handleChange} readOnly={!isEditing} />
        <Field label="Ngày kết thúc bảo hành" name="payload_project_warrantyEndDate" type="date" value={form.payload_project_warrantyEndDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_project_warrantyEndDate))} />
        <Field label="Ngày kết thúc ước tính" name="payload_project_estimatedEndDate" type="date" value={form.payload_project_estimatedEndDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_project_estimatedEndDate))} />
        {renderUserSelectionField("Quản lý dự án", selectedProjectManagerUser)}
        <Field label="Ngày bắt đầu ước tính" name="payload_project_estimatedStartDate" type="date" value={form.payload_project_estimatedStartDate} onChange={handleChange} readOnly={!isEditing} displayValue={formatDateDisplay(parseDateToArray(form.payload_project_estimatedStartDate))} />
      </div>
    </div>
  );
});

export default PayloadProjectDetail;