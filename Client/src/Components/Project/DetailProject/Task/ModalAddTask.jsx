// src/components/Modals/CreateTaskModal.js

import React, { useState, useContext, useEffect } from "react";
import { Button, Form, Modal, Row, Col } from "react-bootstrap";
import axios from "axios";
import { AppContext } from "../../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBan, faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import Select from "react-select";
import { createPortal } from "react-dom";
import UserSelect from "./UserSelect";
import TaskUserCell from "./TaskUserCell";
import { toast } from "react-toastify";
import Image from "react-bootstrap/Image";
const statusOptions = [
  {
    id: 0,
    name: "Đã giao",
    bgColor: "#E6F7FF", // Xanh dương nhạt
    textColor: "#096DD9", // Xanh dương đậm
  },
  {
    id: 1,
    name: "Đang tiến hành",
    bgColor: "#FFE58F", // Vàng nhạt
    textColor: "#D48806", // Vàng cam đậm
  },
  {
    id: 2,
    name: "Đã hoàn thành",
    bgColor: "#D9F7BE", // Xanh lá nhạt
    textColor: "#389E0D", // Xanh đậm
  },
  {
    id: 3,
    name: "Đang trì hoãn",
    bgColor: "#FFF1B8", // Vàng kem
    textColor: "#D46B08", // Cam đậm
  },
  {
    id: 4,
    name: "Chậm tiến độ",
    bgColor: "#FFD6E7", // Hồng nhạt
    textColor: "#CF1322", // Đỏ đậm
  },
];

const customStyles = {
  control: (provided, state) => ({
    ...provided,
    minHeight: "40px",
    width: "100%",
    minWidth: "200px",
    maxWidth: "400px",
    height: "auto",
    borderRadius: "4px",
    borderColor: state.isFocused ? "#80bdff" : "#ccc",
    boxShadow: state.isFocused ? "0 0 0 0.2rem rgba(0,123,255,.25)" : "none",
    backgroundColor: state.selectProps.value?.bgColor || "#fff",
  }),
  singleValue: (provided, state) => ({
    ...provided,
    color: state.selectProps.value?.textColor || "#000",
  }),
  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.data.bgColor,
    color: state.data.textColor,
    cursor: "pointer",
    "&:hover": {
      opacity: 0.9,
    },
  }),
  menu: (provided) => ({
    ...provided,
    marginTop: 0,
    marginBottom: 0,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 9999,
  }),
  menuPortal: (base) => ({
    ...base,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 9999,
  }),
};

// Thêm `parentTaskId` vào props
const CreateTaskModal = ({
  show,
  onClose,
  projectId,
  parentId,
  onTaskCreated,
  title,
}) => {
  const { API_BACK, accessToken } = useContext(AppContext);
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(true);

  const getInitialFormData = () => ({
    parentId: parentId || null,
    projectId: projectId,
    title: "",
    content: "",
    status: statusOptions[0].id,
    note: "",
    startDate: "",
    deadline: "",
    assigneeId: [], // Changed to array
    assignerId: [], // Changed to array
    approverId: [], // Changed to array
    observerIds: [],
    description: "",
  });
  const [newFormData, setNewFormData] = useState(getInitialFormData());

  // Cập nhật projectId và parentId khi props thay đổi
  useEffect(() => {
    setNewFormData((prevData) => ({
      ...prevData,
      projectId: projectId,
      parentId: parentId,
    }));
  }, [projectId, parentId]);

  // Fetch project members when modal opens or projectId changes (giữ nguyên)
  useEffect(() => {
    const fetchMembers = async () => {
      if (!projectId) return;
      setLoadingMembers(true);
      try {
        const response = await axios.get(
          `${API_BACK}/projects/${projectId}/permissions`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );
        setMembers(response.data.data.data[0].permissions || []);
      } catch (error) {
        console.error("Error fetching members:", error);
        toast.error("Lỗi khi tải danh sách thành viên dự án.");
        setMembers([]);
      } finally {
        setLoadingMembers(false);
      }
    };
    if (show) {
      fetchMembers();
    }
  }, [projectId, API_BACK, accessToken, show]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setNewFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSelectChange = (field, selectedOption) => {
    setNewFormData((prevData) => ({
      ...prevData,
      [field]: selectedOption ? selectedOption.value : null,
    }));
  };

  const handleMultiSelectChange = (field, selectedOptions) => {
    setNewFormData((prevData) => ({
      ...prevData,
      [field]: selectedOptions
        ? selectedOptions.map((option) => option.value)
        : [],
    }));
  };

  const formattedStatusOptions = statusOptions.map((status) => ({
    value: status.id,
    label: status.name,
    bgColor: status.bgColor,
    textColor: status.textColor,
  }));

  const formattedMembersOptions = members.map((member) => ({
    value: member.userId,
    label: member.userName,
    avatarUrl: member.avatarUrl,
  }));

  const handleSubmit = async () => {
    // Basic validation
    const requiredFields = {
      title: "Tên công việc",
      content: "Mô tả công việc",
      startDate: "Ngày bắt đầu",
      deadline: "Ngày kết thúc",
    };

    const requiredArrayFields = {
      assignerId: "Người giao",
      assigneeId: "Người phụ trách",
      approverId: "Người kiểm tra/phê duyệt",
    };

    for (const field in requiredFields) {
      if (!newFormData[field] || String(newFormData[field]).trim() === "") {
        toast.warn(`Vui lòng điền đầy đủ thông tin: ${requiredFields[field]}`);
        return;
      }
    }
    for (const field in requiredArrayFields) {
      if (!newFormData[field] || newFormData[field].length === 0) {
        toast.warn(
          `Vui lòng chọn ít nhất một ${requiredArrayFields[
            field
          ].toLowerCase()}`
        );
        return;
      }
    }
    const payload = {
      ...newFormData,
      parentId: newFormData.parentId === 0 ? null : newFormData.parentId,
      startDate: newFormData.startDate,
      deadline: newFormData.deadline,
    };

    try {
      const response = await axios.post(`${API_BACK}/tasks`, payload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      // --- Build the relatedUsers array for UI update ---
      const relatedUsers = [];
      const userMap = new Map(); // To avoid duplicate users

      const addUserToMap = (userId, role, roleName) => {
        const user = members.find((m) => m.userId === userId);
        if (!user) return;

        if (!userMap.has(userId)) {
          userMap.set(userId, {
            userId: user.userId,
            username: user.userName,
            fullName: user.fullName || user.userName,
            avatarUrl: user.avatarUrl,
            roles: [],
          });
        }
        userMap.get(userId).roles.push({ roleId: role, roleName });
      };

      // Process all roles
      payload.approverId.forEach((id) => addUserToMap(id, 0, "APPROVER"));
      payload.assigneeId.forEach((id) => addUserToMap(id, 1, "ASSIGNEE"));
      payload.assignerId.forEach((id) => addUserToMap(id, 2, "ASSIGNER"));
      payload.observerIds.forEach((id) => addUserToMap(id, 3, "OBSERVER"));

      // Convert map to array for the final structure
      userMap.forEach((user) => {
        // For simplicity, we'll just push a representation. Adjust if your TaskRow needs a different structure.
        user.roles.forEach((roleInfo) => {
          const existingUserIndex = relatedUsers.findIndex(
            (u) => u.userId === user.userId && u.roleName === roleInfo.roleName
          );
          if (existingUserIndex === -1) {
            relatedUsers.push({
              userId: user.userId,
              username: user.username,
              fullName: user.fullName,
              avatarUrl: user.avatarUrl,
              role: roleInfo.roleId,
              roleName: roleInfo.roleName,
            });
          }
        });
      });

      const status = statusOptions.find((opt) => opt.id === payload.status);
      toast.success(
        `Công việc "${payload.title}" đã được tạo thành công với trạng thái "${status?.name}".`
      );
      onTaskCreated(response.data.data);

      onClose();
      setNewFormData(getInitialFormData());
    } catch (error) {
      console.error("Error creating task:", error);
      const errorMessage =
        error.response?.data?.message || "Lỗi khi tạo công việc.";
      toast.error(errorMessage);
    }
  };
  const formatUserOptionLabel = ({ label, avatarUrl }) => (
    <div style={{ display: "flex", alignItems: "center" }}>
      <Image
        title={label}
        src={avatarUrl || "default-avatar.png"} // Use a default avatar if none
        roundedCircle
        width={24}
        height={24}
        className="me-2" // Margin right
        // alt={label}
      />
      <span>{label}</span>
    </div>
  );
  if (!show) {
    return null;
  }
  return createPortal(
    <div className="modal-overlay">
      <div
        className="modal-content fixed-layout"
        style={{ maxWidth: "900px", width: "95%" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
          }}
        >
          <div style={{ flex: 1 }}>
            <h2 style={{ justifyContent: "center" }}>
              <FontAwesomeIcon icon={faPlus} className="me-2" />
              Tạo công việc mới {title ? `(Công việc con của: ${title})` : ""}
            </h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div style={{ display: "flex", gap: "20px" }} className="modal-body">
          {/* Left Column */}
          <div style={{ flex: 1 }}>
            {/* Title */}
            <div className="form-group">
              <label htmlFor="taskTitle">
                Tên công việc <span className="text-danger">*</span>
              </label>
              <textarea
                id="taskTitle"
                name="title"
                value={newFormData.title}
                onChange={handleFormChange}
                placeholder="Nhập tên công việc"
                required
                rows={2}
                style={{ overflow: "hidden", resize: "auto", width: "100%" }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
              />
            </div>

            {/* Content/Description */}
            <div className="form-group">
              <label htmlFor="taskContent">
                Mô tả công việc <span className="text-danger">*</span>
              </label>
              <textarea
                id="taskContent"
                rows={3}
                name="content"
                value={newFormData.content}
                onChange={handleFormChange}
                placeholder="Mô tả chi tiết công việc"
                required
                style={{ overflow: "hidden", resize: "none", width: "100%" }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
              />
            </div>

            {/* Start Date */}
            <div className="form-group">
              <label htmlFor="startDate">
                Ngày bắt đầu <span className="text-danger">*</span>
              </label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                value={newFormData.startDate}
                onChange={handleFormChange}
                required
                style={{ width: "100%" }}
              />
            </div>

            {/* Deadline */}
            <div className="form-group">
              <label htmlFor="deadline">
                Ngày kết thúc <span className="text-danger">*</span>
              </label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                value={newFormData.deadline}
                onChange={handleFormChange}
                required
                style={{ width: "100%" }}
              />
            </div>

            {/* Note */}
            <div className="form-group">
              <label htmlFor="taskNote">Ghi chú</label>
              <textarea
                id="taskNote"
                rows={2}
                name="note"
                value={newFormData.note}
                onChange={handleFormChange}
                placeholder="Thêm ghi chú (tùy chọn)"
                style={{ overflow: "hidden", resize: "none", width: "100%" }}
                onInput={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
              />
            </div>
          </div>

          {/* Right Column */}
          <div style={{ flex: 1 }}>
            {/* Assigner */}
            <div className="form-group">
              <label htmlFor="assigner">
                Người giao <span className="text-danger">*</span>
              </label>
              <Select
                id="assigner"
                isMulti
                options={formattedMembersOptions}
                value={formattedMembersOptions.filter((option) =>
                  newFormData.assignerId.includes(option.value)
                )}
                onChange={(selectedOptions) =>
                  handleMultiSelectChange("assignerId", selectedOptions)
                }
                formatOptionLabel={formatUserOptionLabel}
                placeholder="Chọn người giao"
                isDisabled={loadingMembers}
              />
            </div>

            {/* Assignee */}
            <div className="form-group">
              <label htmlFor="assignee">
                Người phụ trách <span className="text-danger">*</span>
              </label>
              <Select
                id="assignee"
                isMulti
                options={formattedMembersOptions}
                value={formattedMembersOptions.filter((option) =>
                  newFormData.assigneeId.includes(option.value)
                )}
                onChange={(selectedOptions) =>
                  handleMultiSelectChange("assigneeId", selectedOptions)
                }
                formatOptionLabel={formatUserOptionLabel}
                placeholder="Chọn người phụ trách"
                isDisabled={loadingMembers}
              />
            </div>

            {/* Approver */}
            <div className="form-group">
              <label htmlFor="approver">
                Người kiểm tra/phê duyệt <span className="text-danger">*</span>
              </label>
              <Select
                id="approver"
                isMulti
                options={formattedMembersOptions}
                value={formattedMembersOptions.filter((option) =>
                  newFormData.approverId.includes(option.value)
                )}
                onChange={(selectedOptions) =>
                  handleMultiSelectChange("approverId", selectedOptions)
                }
                formatOptionLabel={formatUserOptionLabel}
                placeholder="Chọn Người kiểm tra/phê duyệt"
                isDisabled={loadingMembers}
              />
            </div>

            {/* Observers */}
            <div className="form-group">
              <label htmlFor="observers">Người liên quan</label>
              <Select
                id="observers"
                isMulti
                options={formattedMembersOptions}
                value={formattedMembersOptions.filter((option) =>
                  newFormData.observerIds.includes(option.value)
                )}
                onChange={(selectedOptions) =>
                  handleMultiSelectChange("observerIds", selectedOptions)
                }
                formatOptionLabel={formatUserOptionLabel}
                placeholder="Chọn người liên quan"
                isDisabled={loadingMembers}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div
          className="actions sticky-actions"
          style={{ justifyContent: "flex-end" }}
        >
          <button className="btn btn-danger" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
            Hủy
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            <FontAwesomeIcon icon={faPlus} /> Tạo công việc
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("modal-root")
  );
};

export default CreateTaskModal;
