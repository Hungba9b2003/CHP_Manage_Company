import React, { useState, useContext, useEffect, useCallback } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { createPortal } from "react-dom";
import Select from "react-select";
import MultiUserSearch from "./../../User/MultiUserSearch";
import AsyncSelect from "react-select/async";

// Debounce function
const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
};

const ModalAddNotification = ({ show, onClose, onCreated }) => {
  const {
    API_BACK,
    accessToken,
    fetchRoleListData,
    fetchCompanyList,
    fetchDepartmentList,
    roleList,
    companyList,
    departmentList,
  } = useContext(AppContext);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    url: "",
    userIds: [],
    roleIds: [],
    departmentIds: [],
    companyIds: [],
    projectIds: [],
    sendToAll: false,
    navigationPayload: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedProjects, setSelectedProjects] = useState([]);

  useEffect(() => {
    if (show) {
      fetchRoleListData();
      fetchCompanyList();
      fetchDepartmentList();
    }
  }, [show]);

  useEffect(() => {
    if (roleList && roleList.length > 0) {
      setRoles(
        roleList
          .filter((r) => !r.isDeleted)
          .map((r) => ({
            value: r.id,
            label: r.name,
          }))
      );
    }
  }, [roleList]);

  useEffect(() => {
    if (departmentList && departmentList.length > 0) {
      setDepartments(
        departmentList.map((d) => ({
          value: d.id,
          label: `${d.name} (${d.departmentCode})`,
        }))
      );
    }
  }, [departmentList]);

  useEffect(() => {
    if (companyList && companyList.length > 0) {
      setCompanies(companyList.map((c) => ({ value: c.id, label: c.name })));
    }
  }, [companyList]);

  const handleConfirmUsers = (users) => {
    setSelectedUsers(users);
    setFormData((prev) => ({
      ...prev,
      userIds: users.map((user) => user.userId),
    }));
    setShowUserSearch(false);
  };

  const handleRemoveUser = (userId) => {
    setSelectedUsers((prev) => prev.filter((user) => user.userId !== userId));
    setFormData((prev) => ({
      ...prev,
      userIds: prev.userIds.filter((id) => id !== userId),
    }));
  };

  // Điều chỉnh logic xử lý cho cả select và input
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // Kiểm tra name và gán giá trị boolean tương ứng
    if (name === "sendToAll") {
      const isChecked = value === "true"; // Kiểm tra giá trị chuỗi "true"
      setFormData((prev) => {
        const newFormData = { ...prev, [name]: isChecked };
        // Nếu bật "Gửi đến tất cả", xóa các lựa chọn khác
        if (isChecked) {
          newFormData.userIds = [];
          newFormData.roleIds = [];
          newFormData.departmentIds = [];
          newFormData.companyIds = [];
          newFormData.projectIds = [];
          setSelectedUsers([]);
          setSelectedProjects([]);
        }
        return newFormData;
      });
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectChange = (selectedOptions, { name }) => {
    const values = selectedOptions
      ? selectedOptions.map((option) => option.value)
      : [];
    setFormData((prev) => ({ ...prev, [name]: values }));

    if (name === "projectIds") {
      setSelectedProjects(selectedOptions);
    }
  };

  const fetchProjects = useCallback(
    async (inputValue, callback) => {
      try {
        const response = await axios.get(`${API_BACK}/projects`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: {
            searchName: inputValue,
            page: 0,
            size: 10,
          },
        });
        if (response.data.success) {
          const options = response.data.data.data[0].projects.map((p) => ({
            value: p.id,
            label: p.name,
          }));
          callback(options);
        } else {
          toast.error(
            response.data.message || "Không thể lấy danh sách dự án."
          );
          callback([]);
        }
      } catch (error) {
        console.error("Error fetching project list:", error);
        toast.error(
          error?.response?.data?.message || "Lỗi khi lấy danh sách dự án."
        );
        callback([]);
      }
    },
    [API_BACK, accessToken]
  );

  const debouncedFetchProjects = useCallback(debounce(fetchProjects, 2000), [
    fetchProjects,
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // --- Bắt đầu phần kiểm tra mới ---
    if (!formData.title.trim()) {
      toast.error("Vui lòng nhập tiêu đề thông báo.");
      setSubmitting(false);
      return;
    }

    if (!formData.content.trim()) {
      toast.error("Vui lòng nhập nội dung thông báo.");
      setSubmitting(false);
      return;
    }
    // --- Kết thúc phần kiểm tra mới ---

    const payload = {
      title: formData.title,
      content: formData.content || null,
      url: formData.url || null,
      sendToAll: formData.sendToAll,
    };

    if (!formData.sendToAll) {
      // Chỉ thêm các mảng có giá trị vào payload
      const nonNullPayload = Object.fromEntries(
        Object.entries(formData).filter(
          ([key, value]) => Array.isArray(value) && value.length > 0
        )
      );
      Object.assign(payload, nonNullPayload);
    }

    if (formData.navigationPayload) {
      try {
        payload.navigationPayload = JSON.parse(formData.navigationPayload);
      } catch (err) {
        toast.error("Định dạng JSON của 'Navigation Payload' không hợp lệ.");
        setSubmitting(false);
        return;
      }
    }

    // Kiểm tra nếu không phải "sendToAll" mà không có ai được chọn
    if (
      !payload.sendToAll &&
      payload.userIds?.length === 0 &&
      payload.roleIds?.length === 0 &&
      payload.departmentIds?.length === 0 &&
      payload.companyIds?.length === 0 &&
      payload.projectIds?.length === 0
    ) {
      toast.error(
        "Vui lòng chọn ít nhất một người dùng hoặc nhóm để gửi thông báo."
      );
      setSubmitting(false);
      return;
    }

    try {
      const res = await axios.post(
        `${API_BACK}/notifications/create`,
        payload,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.data.success) {
        toast.success("Thông báo đã được tạo và gửi thành công!");
        onClose();
        onCreated();
      } else {
        toast.error(res.data.message || "Không thể tạo thông báo.");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Lỗi khi tạo thông báo.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!show) return null;

  return createPortal(
    <>
      <div className="modal-overlay">
        <div className="modal-content" style={{ maxWidth: "900px" }}>
          <div className="modal-header-fixed">
            <h3>Tạo Thông báo Thủ công</h3>
            <button onClick={onClose} className="modal-close-btn">
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div className="modal-main-content">
            <div className="form-group">
              <label htmlFor="sendToAll">Gửi đến tất cả người dùng</label>
              <select
                name="sendToAll"
                id="sendToAll"
                value={formData.sendToAll.toString()} // Chuyển boolean về chuỗi để phù hợp với <select>
                onChange={handleInputChange}
              >
                <option value="false">Không</option>
                <option value="true">Có</option>
              </select>
            </div>
            {!formData.sendToAll && (
              <div className="form-group-grid">
                <label className="grid-label">
                  Chọn người dùng/nhóm cụ thể
                </label>
                <div className="grid-container">
                  <div className="grid-item full-width">
                    <label>Người dùng</label>
                    <div className="selected-users-container">
                      {selectedUsers.length > 0 ? (
                        selectedUsers.map((user) => (
                          <div key={user.userId} className="selected-user-card">
                            <img
                              src={user.avatarUrl}
                              alt={user.fullName}
                              className="selected-user-avatar"
                            />
                            <span className="selected-user-name">
                              {user.fullName}
                            </span>
                            <button
                              className="selected-user-remove-btn"
                              onClick={() => handleRemoveUser(user.userId)}
                            >
                              <FontAwesomeIcon icon={faTimes} />
                            </button>
                          </div>
                        ))
                      ) : (
                        <span className="no-user-selected">
                          Chưa có người dùng nào được chọn.
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary mt-2"
                      onClick={() => setShowUserSearch(true)}
                      style={{
                        backgroundColor: "#007bff",
                        color: "white",
                        border: "none",
                        padding: "10px 15px",
                        borderRadius: "5px",
                      }}
                    >
                      Chọn người dùng
                    </button>
                  </div>
                  <div className="grid-item">
                    <label>Vai trò</label>
                    <Select
                      name="roleIds"
                      isMulti
                      options={roles}
                      value={roles.filter((option) =>
                        formData.roleIds.includes(option.value)
                      )}
                      onChange={handleSelectChange}
                      isDisabled={loadingData}
                    />
                  </div>
                  <div className="grid-item">
                    <label>Bộ phận</label>
                    <Select
                      name="departmentIds"
                      isMulti
                      options={departments}
                      value={departments.filter((option) =>
                        formData.departmentIds.includes(option.value)
                      )}
                      onChange={handleSelectChange}
                      isDisabled={loadingData}
                    />
                  </div>
                  <div className="grid-item">
                    <label>Công ty</label>
                    <Select
                      name="companyIds"
                      isMulti
                      options={companies}
                      value={companies.filter((option) =>
                        formData.companyIds.includes(option.value)
                      )}
                      onChange={handleSelectChange}
                      isDisabled={loadingData}
                    />
                  </div>
                  <div className="grid-item">
                    <label>Dự án</label>
                    <AsyncSelect
                      name="projectIds"
                      isMulti
                      cacheOptions
                      defaultOptions
                      loadOptions={debouncedFetchProjects}
                      value={selectedProjects}
                      onChange={handleSelectChange}
                      placeholder="Gõ tên dự án..."
                    />
                  </div>
                </div>
              </div>
            )}
            <div className="form-group">
              <label>Tiêu đề *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Nội dung (hỗ trợ HTML đơn giản)</label>
              <textarea
                name="content"
                value={formData.content}
                rows={2}
                style={{
                  overflow: "hidden",
                  height: "auto",
                }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
                onChange={handleInputChange}
              ></textarea>
            </div>
            <div className="form-group">
              <label>URL điều hướng</label>
              <input
                type="text"
                name="url"
                value={formData.url}
                onChange={handleInputChange}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Đang gửi..." : "Gửi thông báo"}
            </button>
          </div>
        </div>
      </div>

      {showUserSearch && (
        <MultiUserSearch
          show={showUserSearch}
          onClose={() => setShowUserSearch(false)}
          onConfirm={handleConfirmUsers}
          API_BACK={API_BACK}
          accessToken={accessToken}
          selectedUsers={selectedUsers}
          disableRoleSelection={true}
        />
      )}
    </>,
    document.getElementById("modal-root")
  );
};

export default ModalAddNotification;
