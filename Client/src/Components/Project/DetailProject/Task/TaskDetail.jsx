import React, { useState, useContext, useEffect, useRef, useMemo } from "react";
import { Button, Form, Col, Row, Image, Dropdown } from "react-bootstrap";
import axios from "axios";
import { useParams } from "react-router-dom";
import moment from "moment";
import { AppContext } from "../../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Select from "react-select";
import UserSelect from "./UserSelect";
import ModalAddTask from "./ModalAddTask";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";
import {
  faTimes,
  faPen,
  faInfoCircle,
  faUserCircle,
  faCalendarAlt,
  faPaperclip,
  faTasks,
  faCheckCircle,
  faPlus,
  faHistory,
  faBan,
  faSave,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import TaskHistory from "./TaskHistory";

import { FaChevronDown } from "react-icons/fa";
// --- Helper Functions ---
const formatDate = (dateArray) => {
  if (!dateArray || dateArray.length < 3) return "N/A";
  const [year, month, day] = dateArray;
  return `${String(day).padStart(2, "0")}/${String(month).padStart(
    2,
    "0"
  )}/${year}`;
};
const customStyles = {
  control: (provided, state) => ({
    ...provided,
    minWidth: "150px",
    minHeight: "38px",
    borderRadius: "4px",
    borderColor: state.isFocused ? "#80bdff" : "#ccc",
    boxShadow: state.isFocused ? "0 0 0 0.2rem rgba(0,123,255,.25)" : "none",
    backgroundColor: state.selectProps.value?.bgColor || "#e0e0e0",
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
    marginTop: 0, // Xóa khoảng cách trên
    marginBottom: 0, // Xóa khoảng cách dưới
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 9999,
  }),
  menuPortal: (base) => ({
    ...base,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 9999, // rất quan trọng để nằm trên modal overlay
  }),
};
const formatDateForInput = (dateArray) => {
  if (!dateArray || dateArray.length < 3) return "";
  const [year, month, day] = dateArray;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
};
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
  {
    id: 5,
    name: "Đang chờ duyệt",
    bgColor: "#FFF1B8", // Vàng kem
    textColor: "#D46B08", // Cam đậm
  },
];

const TaskDetail = ({
  onlyView,
  taskId,
  projectId,
  showModal,
  onClose,
  onSelectTask,
  role,
  onTaskUpdated,
  member,
}) => {
  const getUserIdByRole = (users, roleName) => {
    return users.find((u) => u.roleName === roleName)?.userId || null;
  };
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const assigneeSelectRef = useRef(null);
  const [editingAssigneeCell, setEditingAssigneeCell] = useState(null);
  const [members, setMembers] = useState(member);
  const getObserverIds = (users) => {
    return (
      (users || [])
        .filter((u) => u.roleName === "OBSERVER")
        .map((u) => u.userId) || []
    );
  };

  const [showModalAddTask, setShowModalAddTask] = useState(false);

  const handleOpenCreateTaskModal = () => setShowModalAddTask(true);
  const handleCloseCreateTaskModal = () => setShowModalAddTask(false);

  const [isEditing, setIsEditing] = useState(false);
  const { API_BACK, accessToken, userInfor } = useContext(AppContext);
  const [taskDetail, setTaskDetails] = useState(null);
  const [statusChange, setStatusChange] = useState(false);
  const [subTasks, setSubTasks] = useState([]);
  const [relatedUsers, setRelatedUsers] = useState([]);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    status: 0,
    note: "",
    startDate: "",
    deadline: "",
    assigneeId: [],
    assignerId: [],
    approverId: [],
    observerIds: [],
    description: "",
  });
  const getUserIdsByRole = (users, roleName) => {
    if (!users || !Array.isArray(users)) return [];
    return users.filter((u) => u.roleName === roleName).map((u) => u.userId);
  };
  const fetchMembers = async () => {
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
      const errorMessage =
        error?.response?.data?.message || "Lỗi khi tải thành viên dự án.";
      toast.error(errorMessage);
      return [];
    }
  };
  useEffect(() => {
    if (!members || members?.length === 0) {
      fetchMembers();
    }
  }, []);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        assigneeSelectRef.current &&
        !assigneeSelectRef.current.contains(event.target)
      ) {
        setEditingAssigneeCell(null); // Đóng chế độ sửa
      }
    };

    if (editingAssigneeCell) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [editingAssigneeCell]);
  useEffect(() => {
    if (showModal && taskId) {
      fetchTaskDetails();
      fetchSubTasks();
    } else if (!showModal) {
      setTaskDetails(null);
      setSubTasks([]);
      setIsEditing(false);
    }
  }, [showModal, taskId]);

  const totalTasks = subTasks?.length;
  const completedTasks = subTasks?.filter((task) => task.completed).length;
  const percentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  const handleTaskCreated = (newTask) => {
    setSubTasks((prevSubTasks) => [...prevSubTasks, newTask]);
  };
  const fetchTaskDetails = async () => {
    try {
      const response = await axios.get(`${API_BACK}/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = response.data.data;
      setTaskDetails(data);

      const foundStatusOption = statusOptions.find(
        (s) => s.name === data.status
      );
      const initialStatusId = foundStatusOption ? foundStatusOption.id : 0;

      // *** UPDATED: Populate formData with arrays of IDs ***
      setFormData({
        title: data.title || "",
        content: data.content || "",
        status: initialStatusId,
        note: data.note || "",
        startDate: formatDateForInput(data.startDate),
        deadline: formatDateForInput(data.deadline),
        assigneeIds: getUserIdsByRole(data.relatedUsers, "ASSIGNEE"),
        assignerIds: getUserIdsByRole(data.relatedUsers, "ASSIGNER"),
        approverIds: getUserIdsByRole(data.relatedUsers, "APPROVER"),
        observerIds: getUserIdsByRole(data.relatedUsers, "OBSERVER"),
      });

      setRelatedUsers(data.relatedUsers || []);
    } catch (error) {
      console.error("Error fetching task details:", error);
      setTaskDetails(null);
    }
  };
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };
  const checkPermissionChangeStatus = () => {
    if (
      // role === "0" ||
      // role === "1" ||
      role === "Quản trị viên" ||
      role === 2 ||
      role === 3
    ) {
      return true;
    }
    if (userInfor.roles.find((role) => role.roleName === "Quản trị viên")) {
      return true;
    }
    return false;
  };

  const checkRestorePermission = () => {
    // 1. Lấy thông tin cần thiết
    const currentUserRoles = userInfor?.roles || [];
    const isUserAdmin = currentUserRoles.some((r) => r.roleName === "ADMIN");

    const relatedUsers = taskDetail?.relatedUsers || [];
    const isUserAssigner = relatedUsers.some(
      (u) => u.userId === userInfor?.userId && u.roleName === "ASSIGNER"
    );
    const isUserApprover = relatedUsers.some(
      (u) => u.userId === userInfor?.userId && u.roleName === "APPROVER"
    );

    // 2. Kiểm tra các vai trò được phép khôi phục
    // - Người giao task
    if (isUserAssigner) {
      return true;
    }
    // - Người phê duyệt task
    if (isUserApprover) {
      return true;
    }
    // - Quản trị viên (ADMIN) ở userInfor
    if (isUserAdmin) {
      return true;
    }
    // - Vai trò '0' hoặc '1' trong dự án (ví dụ: Project Manager, Deputy Project Manager)
    if (role == 0 || role == 1) {
      return true;
    }

    // Nếu không khớp với bất kỳ vai trò nào trên, không có quyền
    return false;
  };
  const handleSave = async () => {
    const confirm = window.confirm("Bạn có chắc chắn muốn lưu thay đổi?");
    if (!confirm) return;

    // ... (giữ nguyên phần kiểm tra các trường bắt buộc) ...

    const startDate = moment(formData.startDate, "YYYY-MM-DD");
    const deadline = moment(formData.deadline, "YYYY-MM-DD");
    if (startDate.isAfter(deadline)) {
      toast.error("Ngày bắt đầu không được sau Ngày kết thúc.");
      return;
    }

    const currentUserRoleOnTask = taskDetail.relatedUsers
      .filter((u) => u.userId === userInfor.userId)
      .map((u) => u.roleName);
    const statusHasChanged =
      formData.status !==
      statusOptions.find((s) => s.name === taskDetail.status)?.id;
    const payload = { ...formData };

    // --- THAY ĐỔI LOGIC Ở ĐÂY ---
    let isUpdateCompleted = false;
    // 1. Logic cho ASSIGNEE chỉ được yêu cầu thay đổi trạng thái
    if (
      currentUserRoleOnTask.includes("ASSIGNEE") &&
      role !== "Quản trị viên" && // Giữ lại logic này nếu 'Quản trị viên' có quyền cao hơn
      statusHasChanged
    ) {
      try {
        await axios.put(
          `${API_BACK}/tasks/${taskId}/updateTaskStatus`,
          { newStatus: formData.status },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (
          formData.status === 2 &&
          !currentUserRoleOnTask.includes("APPROVER") &&
          !currentUserRoleOnTask.includes("ASSIGNER")
        ) {
          toast.info(
            "Yêu cầu thay đổi trạng thái của bạn đã được gửi đi để chờ phê duyệt."
          );
          if (onTaskUpdated) {
            onTaskUpdated({
              type: "statusChange",
              taskId: taskId,
              status: statusOptions.find((s) => s.id === 5).name, // Gửi tên trạng thái
              requestStatus: "Đang chờ duyệt",
            });
          }
        } else {
          toast.success("Cập nhật trạng thái công việc thành công!");
          if (onTaskUpdated) {
            onTaskUpdated({
              type: "statusChange",
              taskId: taskId,
              status: statusOptions.find((s) => s.id === formData.status).name, // Gửi tên trạng thái
              requestStatus: "Đã phê duyệt", // Giả sử khi cập nhật thành công, trạng thái yêu cầu sẽ được phê duyệt
            });
          }
        }
        fetchTaskDetails();
        setIsEditing(false);
        isUpdateCompleted = true; // Đánh dấu rằng việc cập nhật đã xong
      } catch (error) {
        console.error("Error requesting status change:", error);
        toast.error(
          "Yêu cầu thay đổi trạng thái thất bại." +
            error.response?.data?.message || " Vui lòng thử lại."
        );
        isUpdateCompleted = true; // Cũng đánh dấu là đã xong để không chạy tiếp
      }
    }

    // 2. Logic cho các vai trò có quyền chỉnh sửa đầy đủ
    if (
      !isUpdateCompleted &&
      (role === "0" ||
        role === "1" ||
        role === "Quản trị viên" ||
        currentUserRoleOnTask.includes("ASSIGNER") ||
        currentUserRoleOnTask.includes("APPROVER"))
    ) {
      try {
        // Chuẩn bị payload để cập nhật các trường, bao gồm cả status mới
        const updatePayload = {
          title: payload.title,
          content: payload.content,
          status: payload.status,
          note: payload.note,
          startDate: payload.startDate,
          deadline: payload.deadline,
          assigneeIds: payload.assigneeIds,
          assignerIds: payload.assignerIds,
          approverIds: payload.approverIds,
          observerIds: payload.observerIds,
        };

        await axios.put(`${API_BACK}/tasks/${taskId}`, updatePayload, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        toast.success("Cập nhật công việc thành công!");
        if (onTaskUpdated) {
          onTaskUpdated({ ...updatePayload, taskId: taskId });
        }

        await axios.put(
          `${API_BACK}/tasks/${taskId}/updateTaskStatus`,
          { newStatus: formData.status },
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        fetchTaskDetails();
        setIsEditing(false);
      } catch (error) {
        console.error("Error updating task:", error);
        toast.error(
          "Lưu thay đổi thất bại." + error.response?.data?.message ||
            " Vui lòng thử lại."
        );
      }
    }
  };

  const handleCancel = () => {
    if (taskDetail) {
      fetchTaskDetails();
      setIsEditing(false);
    }
  };

  const fetchSubTasks = async () => {
    if (!taskId) return;
    if (onlyView) return;
    try {
      const response = await axios.get(
        `${API_BACK}/tasks/parent/${taskId}/childrenTasks`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      setSubTasks(response.data.data || []);
    } catch (error) {
      toast.error(
        "Lỗi khi lấy danh sách công việc con. " + error.response.data.message
      );
    }
  };

  const isPendingApproval = taskDetail?.requestStatus === "Đang chờ duyệt";
  const isApprovedAndCompleted =
    taskDetail?.requestStatus === "Đã phê duyệt" &&
    taskDetail?.status === "Đã hoàn thành";

  // HÀM 1: KIỂM TRA QUYỀN VÀO CHẾ ĐỘ SỬA
  const checkCanEnterEditMode = (task) => {
    if (isPendingApproval) {
      return false;
    }
    if (!userInfor || !Array.isArray(userInfor.roles)) {
      return false;
    }
    if (!task) {
      return false;
    }
    // ===================================
    if (role === "0" || role === "1") return true;
    if (userInfor.roles.find((r) => r.roleName === "ADMIN")) return true;
    const rolesCanEnterEdit = ["ASSIGNER", "ASSIGNEE", "APPROVER"];
    // Sửa lại userInfor.userId thành userInfor.id
    if (
      task.relatedUsers.some(
        (user) =>
          user.userId === userInfor.userId &&
          rolesCanEnterEdit.includes(user.roleName)
      )
    ) {
      return true;
    }
  };

  // HÀM 2: KIỂM TRA QUYỀN SỬA TOÀN BỘ
  const checkFullEditPermission = (task) => {
    // === THÊM BƯỚC KIỂM TRA AN TOÀN ===
    if (!task) {
      return false;
    }
    if (!userInfor || !Array.isArray(userInfor.roles)) {
      return false;
    }
    // ===================================

    if (
      role === "Giám đốc dự án" ||
      role === "Trưởng nhóm" ||
      role == "0" ||
      role == "1"
    )
      return true;
    if (userInfor.roles.find((r) => r.roleName === "ADMIN")) return true;
    const rolesCanEditFully = ["ASSIGNER", "APPROVER"];
    if (
      task.relatedUsers.some(
        (user) =>
          user.userId === userInfor.userId &&
          rolesCanEditFully.includes(user.roleName)
      )
    ) {
      return true;
    }

    // Sửa lại userInfor.userId thành userInfor.id
    return false;
  };
  const canEnterEditMode = checkCanEnterEditMode(taskDetail);
  const hasFullEditPermission = checkFullEditPermission(taskDetail);
  // Giả lập dữ liệu cho dropdowns

  const formattedStatusOptions = statusOptions.map((status) => ({
    value: status.id,
    label: status.name,
    bgColor: status.bgColor,
    textColor: status.textColor,
  }));

  const formattedMembersOptions = members?.map((member) => ({
    value: member.userId,
    label: member.userName,
    avatarUrl: member.avatarUrl,
  }));

  const getSelectMemberValue = (memberId) => {
    return formattedMembersOptions.find((option) => option.value === memberId);
  };

  const getMultiSelectMemberValues = (memberIdsArray) => {
    if (!memberIdsArray || !Array.isArray(memberIdsArray)) return [];
    return formattedMembersOptions.filter((option) =>
      memberIdsArray.includes(option.value)
    );
  };
  // Function to get the currently selected option object for react-select's 'value' prop
  const getSelectValue = (currentStatusName) => {
    return formattedStatusOptions.find(
      (option) => option.label === currentStatusName
    );
  };

  const getSelectValueForStatus = (currentStatusId) => {
    return formattedStatusOptions.find(
      (option) => option.value === currentStatusId
    );
  };
  // Function to handle changes from react-select
  const handleStatusSelectChange = (selectedOption) => {
    setFormData((prevData) => ({
      ...prevData,
      status: selectedOption ? selectedOption.value : null,
    }));
  };
  const handleObserverSelectChange = (selectedOptions) => {
    setFormData((prevData) => ({
      ...prevData,
      observerIds: selectedOptions
        ? selectedOptions.map((option) => option.value)
        : [],
    }));
  };
  const handleUserSelectChange = (field, selectedOption) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: selectedOption ? selectedOption.value : null,
    }));
  };
  const customStyles = {
    control: (provided, state) => ({
      ...provided,
      minWidth: "150px",
      minHeight: "38px",
      borderRadius: "4px",
      borderColor: state.isFocused ? "#80bdff" : "#ccc",
      boxShadow: state.isFocused ? "0 0 0 0.2rem rgba(0,123,255,.25)" : "none",
      backgroundColor: state.selectProps.value?.bgColor || "#e0e0e0",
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
      marginTop: 0, // Xóa khoảng cách trên
      marginBottom: 0, // Xóa khoảng cách dưới
      paddingTop: 0,
      paddingBottom: 0,
      zIndex: 9999,
    }),
    menuPortal: (base) => ({
      ...base,
      paddingTop: 0,
      paddingBottom: 0,
      zIndex: 9999, // rất quan trọng để nằm trên modal overlay
    }),
  };

  // : Check permission to edit subtasks in the table
  const checkSubtaskEditPermission = (subTask) => {
    if (!userInfor || !Array.isArray(userInfor.roles) || !subTask) return false;
    // PM and Admin have full control
    if (
      role === "Giám đốc dự án" ||
      role === "Trưởng nhóm" ||
      userInfor.roles.some((r) => r.roleName === "ADMIN")
    )
      return true;

    // Assigner or Approver of the PARENT task can edit subtasks
    const rolesCanEditSubtasks = ["ASSIGNER", "APPROVER"];
    return subTask.relatedUsers.some(
      (user) =>
        user.userId === userInfor.userId &&
        rolesCanEditSubtasks.includes(user.roleName)
    );
  };
  // : Handler to change subtask's assignee
  const handleSubtaskAssigneesUpdate = async (subtaskId, selectedOptions) => {
    const newUserIds = selectedOptions
      ? selectedOptions.map((opt) => opt.value)
      : [];

    // Cập nhật giao diện ngay lập tức (Optimistic Update)
    const originalSubTasks = [...subTasks]; // Giữ lại trạng thái cũ để rollback nếu lỗi
    const newSubTasks = subTasks.map((st) => {
      if (st.id === subtaskId) {
        const newAssignees = members.filter((m) =>
          newUserIds.includes(m.userId)
        );
        const otherUsers = st.relatedUsers.filter(
          (u) => u.roleName !== "ASSIGNEE"
        );
        const updatedUsers = [
          ...otherUsers,
          ...newAssignees.map((a) => ({ ...a, roleName: "ASSIGNEE" })),
        ];
        return { ...st, relatedUsers: updatedUsers };
      }
      return st;
    });
    setSubTasks(newSubTasks);
    setEditingAssigneeCell(null); // Đóng chế độ sửa

    // Gọi API
    try {
      await axios.put(
        `${API_BACK}/tasks/${subtaskId}/assigneeUserTask`,
        { userIds: newUserIds }, // Gửi đi một mảng các ID
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
    } catch (error) {
      console.error("Error updating subtask assignees:", error);
      // alert("Lỗi: Không thể cập nhật người phụ trách.");
      const errorMessage =
        error?.response?.data?.message ||
        "Lỗi: Không thể cập nhật người phụ trách.";
      toast.error(errorMessage);
      setSubTasks(originalSubTasks);
    }
  };

  const handleMultiUserSelectChange = (field, selectedOptions) => {
    setFormData((prevData) => ({
      ...prevData,
      [field]: selectedOptions
        ? selectedOptions.map((option) => option.value)
        : [],
    }));
  };

  const handleRestoreTask = async () => {
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn khôi phục công việc này không? trạng thái sẽ được đặt lại về 'Đã giao'."
    );
    if (!confirm) return;
    try {
      await axios.put(
        `${API_BACK}/tasks/${taskId}/revert`,
        {
          params: { id: taskId },
        },
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      onTaskUpdated({
        type: "revert",
        taskId: taskId,
        status: "Đã giao",
      });
      toast.success("Công việc đã được đổi thành đã giao!");
      fetchTaskDetails();
    } catch (error) {
      console.error("Error restoring task:", error);
      toast.error(
        "Lỗi khi khôi phục công việc. " + error.response?.data?.message ||
          " Vui lòng thử lại."
      );
    }
  };
  const taskCantBeEdited =
    canEnterEditMode && !isApprovedAndCompleted && !isPendingApproval;
  // const assigneeOptions = useMemo(() => {
  //   const assignerIds = formData.assignerIds || [];
  //   const approverIds = formData.approverIds || [];
  //   return formattedMembersOptions.filter(
  //     (option) =>
  //       !assignerIds.includes(option.value) &&
  //       !approverIds.includes(option.value)
  //   );
  // }, [formattedMembersOptions, formData.assignerIds, formData.approverIds]);
  // const assignerOptions = useMemo(() => {
  //   const assigneeIds = formData.assigneeIds || [];
  //   return formattedMembersOptions.filter(
  //     (option) => !assigneeIds.includes(option.value)
  //   );
  // }, [formattedMembersOptions, formData.assigneeIds]);
  // const approverOptions = useMemo(() => {
  //   const assigneeIds = formData.assigneeIds || [];
  //   return formattedMembersOptions.filter(
  //     (option) => !assigneeIds.includes(option.value)
  //   );
  // }, [formattedMembersOptions, formData.assigneeIds]); // --- Render Logic ---
  const assigneeOptions = formattedMembersOptions;
  const assignerOptions = formattedMembersOptions;
  const approverOptions = formattedMembersOptions;

  if (!showModal) return null;

  if (!taskDetail || !userInfor) {
    return createPortal(
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "600px", width: "90%" }}
        >
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Đang tải...</p>
          </div>
        </div>
      </div>,
      document.getElementById("modal-root")
    );
  }
  return createPortal(
    <>
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ paddingRight: "0px", maxWidth: "1200px" }}
        >
          <div className="modal-header-fixed">
            {/* Breadcrumbs */}
            {taskDetail?.breadcrumbs && taskDetail?.breadcrumbs?.length > 0 && (
              <nav aria-label="breadcrumb">
                <ol
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    listStyle: "none",
                    padding: "0 20px", // Adjusted padding for header
                    margin: 0,
                    fontSize: "14px",
                  }}
                >
                  {taskDetail?.breadcrumbs?.map((crumb, index) => (
                    <li
                      key={crumb.id}
                      style={{ display: "flex", alignItems: "center" }}
                    >
                      <span
                        className={
                          crumb.id === taskDetail.id
                            ? "breadcrumb-item is-active"
                            : "breadcrumb-item"
                        }
                        onClick={() => {
                          if (crumb.id !== taskDetail.id) {
                            onSelectTask(crumb.id);
                          }
                        }}
                      >
                        {crumb.key}
                      </span>

                      {index < taskDetail?.breadcrumbs?.length - 1 && (
                        <span style={{ margin: "0 8px", color: "#6c757d" }}>
                          /
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {/* Task Title (moved here) */}
            <div
              className="subtask-modal-header"
              style={{ padding: "0 20px 10px 20px" }}
            >
              {isEditing ? (
                <>
                  <label>Tên công việc</label>
                  <textarea
                    style={{
                      overflow: "hidden",
                      height: "auto",
                    }}
                    onInput={(e) => {
                      e.target.style.height = "auto";
                      e.target.style.height = e.target.scrollHeight + "px";
                    }}
                    className="form-control"
                    name="title"
                    value={formData.title}
                    onChange={handleFormChange}
                    disabled={!hasFullEditPermission}
                  />
                </>
              ) : (
                <h2 style={{ margin: 0, textAlign: "left", marginTop: "20px" }}>
                  Chi tiết của:{" "}
                  <span
                    style={{ textTransform: "capitalize", color: "#0d6efd" }}
                  >
                    {taskDetail.title}
                  </span>
                </h2>
              )}
            </div>

            {/* Nút đóng modal - Always at the top-right */}
            <button className="modal-close-btn" onClick={onClose}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
          <div className="modal-main-content">
            <div className="subtask-modal-body">
              {/* LEFT COLUMN */}
              <div className="subtask-main-content">
                {/* Description */}
                <div className="subtask-section">
                  <label>Mô tả</label>
                  {isEditing ? (
                    <Form.Control
                      as="textarea"
                      rows={3}
                      style={{
                        overflow: "hidden",
                        height: "auto",
                      }}
                      onInput={(e) => {
                        e.target.style.height = "auto";
                        e.target.style.height = e.target.scrollHeight + "px";
                      }}
                      name="content"
                      value={formData.content}
                      onChange={handleFormChange}
                      disabled={!hasFullEditPermission}
                    />
                  ) : (
                    <div className="description-content">
                      <p>{taskDetail.content}</p>
                    </div>
                  )}
                </div>

                {!onlyView && (
                  <div className="subtask-section">
                    <label>Công việc con</label>
                    {/* Progress Bar */}
                    <div className="scrollable-table-container">
                      <table className="sub-task-table">
                        <thead>
                          <tr>
                            <th>Tên công việc</th>
                            <th>Người phụ trách</th>
                            <th>Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subTasks.map((subtask) => {
                            const canEditSubtasksInTable =
                              checkSubtaskEditPermission(subtask);
                            let statusInfo = statusOptions.find(
                              (s) => s.name === subtask.status
                            );
                            if (subtask.requestStatus === "Đang chờ duyệt") {
                              statusInfo = statusOptions.find(
                                (s) => s.name === "Đang chờ duyệt"
                              );
                            }
                            const currentAssignees =
                              subtask.relatedUsers?.filter(
                                (u) => u.roleName === "ASSIGNEE"
                              ) || [];

                            return (
                              <tr key={subtask.id}>
                                {/* THÊM data-label Ở ĐÂY */}
                                <td
                                  data-label="Tên công việc"
                                  title={subtask.title}
                                  onClick={() => onSelectTask(subtask.id)}
                                  style={{ cursor: "pointer" }}
                                >
                                  {subtask.title}
                                </td>

                                {/* VÀ Ở ĐÂY */}
                                <td
                                  data-label="Người phụ trách"
                                  className="assignee-cell"
                                  onClick={() =>
                                    canEditSubtasksInTable &&
                                    setEditingAssigneeCell(subtask.id)
                                  }
                                >
                                  <div className="member-filter-container">
                                    {currentAssignees?.length > 0 ? (
                                      currentAssignees.map((user) => (
                                        <div
                                          key={user.userId}
                                          className="avatar-item"
                                          title={user.fullName}
                                        >
                                          {user.avatarUrl ? (
                                            <img
                                              src={user.avatarUrl}
                                              alt={user.fullName}
                                            />
                                          ) : (
                                            <span className="initials">
                                              {/* Giả sử bạn có hàm getInitials */}
                                            </span>
                                          )}
                                        </div>
                                      ))
                                    ) : (
                                      <span className="no-assignee">
                                        Chưa gán
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* VÀ Ở ĐÂY */}
                                <td data-label="Trạng thái">
                                  <span
                                    style={{
                                      backgroundColor: statusInfo?.bgColor,
                                      color: statusInfo?.textColor,
                                      padding: "5px 10px",
                                      borderRadius: "4px",
                                      fontSize: "0.85rem",
                                    }}
                                  >
                                    {statusInfo?.name || "N/A"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <button
                      className="btn-add-subtask-detail"
                      style={{
                        width: "100%",

                        padding: "10px 0",

                        border: "1px solid #e0e0e0",

                        borderTop: "none",

                        backgroundColor: "white",

                        borderRadius: "0 0 10px 10px",
                      }}
                      onClick={handleOpenCreateTaskModal}
                    >
                      <FontAwesomeIcon icon={faPlus} className="me-2" /> Tạo
                      thêm công việc con
                    </button>
                  </div>
                )}
              </div>
              {/* === CỘT PHẢI: BẢNG CHI TIẾT === */}
              <div className="subtask-details-panel">
                {/* --- Status --- */}
                <div className="detail-item">
                  <span className="detail-label">Trạng thái</span>
                  <Select
                    menuPlacement="auto"
                    menuPosition="fixed"
                    classNamePrefix="status-select"
                    options={formattedStatusOptions.slice(0, 5)}
                    value={
                      taskDetail.requestStatus === "Đang chờ duyệt"
                        ? getSelectValueForStatus(5)
                        : getSelectValueForStatus(formData.status)
                    }
                    onChange={(selected) => {
                      handleStatusSelectChange(selected);
                    }}
                    styles={customStyles}
                    menuPortalTarget={document.body}
                    isDisabled={
                      !isEditing ||
                      isApprovedAndCompleted ||
                      !checkPermissionChangeStatus
                    }
                  />
                </div>
                {isApprovedAndCompleted && (
                  <div className="approved-notice">
                    <FontAwesomeIcon icon={faCheckCircle} />
                    <span>Đã duyệt, không thể đổi trạng thái.</span>
                  </div>
                )}
                {/* --- Assignee --- */}
                <div className="detail-item">
                  <span className="detail-label">Người phụ trách</span>

                  {members?.length > 0 ? (
                    isEditing ? (
                      <UserSelect
                        options={assigneeOptions}
                        value={getMultiSelectMemberValues(formData.assigneeIds)}
                        onChange={(options) =>
                          handleMultiUserSelectChange("assigneeIds", options)
                        }
                        placeholder="Chọn người phụ trách"
                        isMulti={true}
                        isDisabled={!hasFullEditPermission}
                      />
                    ) : (
                      <div className="avatar-stack">
                        {getMultiSelectMemberValues(formData.assigneeIds).map(
                          (user) => (
                            <Image
                              key={user.value}
                              src={user.avatarUrl || "/default-avatar.png"}
                              roundedCircle
                              width={28}
                              height={28}
                              title={user.label}
                              className="avatar-item"
                            />
                          )
                        )}
                      </div>
                    )
                  ) : (
                    <div className="spinner-container">
                      <div className="spinner"></div>
                      <p>Đang tải...</p>
                    </div>
                  )}
                </div>
                {/* --- Reviewer --- */}
                <div className="detail-item">
                  <span className="detail-label" style={{ whiteSpace: "wrap" }}>
                    Người kiểm tra/phê duyệt
                  </span>

                  {members?.length > 0 ? (
                    isEditing ? (
                      <UserSelect
                        options={approverOptions}
                        value={getMultiSelectMemberValues(formData.approverIds)}
                        onChange={(options) =>
                          handleMultiUserSelectChange("approverIds", options)
                        }
                        placeholder="Chọn Người kiểm tra/Phê duyệt"
                        isMulti={true}
                        isDisabled={!hasFullEditPermission}
                      />
                    ) : (
                      <div className="avatar-stack">
                        {getMultiSelectMemberValues(formData.approverIds).map(
                          (user) => (
                            <Image
                              key={user.value}
                              src={user.avatarUrl || "/default-avatar.png"}
                              roundedCircle
                              width={28}
                              height={28}
                              title={user.label}
                              className="avatar-item"
                            />
                          )
                        )}
                      </div>
                    )
                  ) : (
                    <div className="spinner-container">
                      <div className="spinner"></div>
                      <p>Đang tải...</p>
                    </div>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Người giao</span>
                  {members?.length > 0 ? (
                    isEditing ? (
                      <UserSelect
                        options={assignerOptions}
                        value={getMultiSelectMemberValues(formData.assignerIds)}
                        onChange={(options) =>
                          handleMultiUserSelectChange("assignerIds", options)
                        }
                        placeholder="Chọn người giao"
                        isMulti={true}
                        isDisabled={!hasFullEditPermission}
                      />
                    ) : (
                      <div className="avatar-stack">
                        {getMultiSelectMemberValues(formData.assignerIds).map(
                          (user) => (
                            <Image
                              key={user.value}
                              src={user.avatarUrl || "/default-avatar.png"}
                              roundedCircle
                              width={28}
                              height={28}
                              title={user.label}
                              className="avatar-item"
                            />
                          )
                        )}
                      </div>
                    )
                  ) : (
                    <div className="spinner-container">
                      <div className="spinner"></div>
                      <p>Đang tải...</p>
                    </div>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Người liên quan</span>
                  {formattedMembersOptions?.length > 0 ? (
                    isEditing ? (
                      <UserSelect
                        options={formattedMembersOptions}
                        value={getMultiSelectMemberValues(formData.observerIds)}
                        onChange={(options) =>
                          handleMultiUserSelectChange("observerIds", options)
                        }
                        placeholder="Chọn người liên quan"
                        isMulti={true}
                        isDisabled={!hasFullEditPermission}
                      />
                    ) : (
                      <div className="avatar-stack">
                        {getMultiSelectMemberValues(formData.observerIds).map(
                          (user) => (
                            <Image
                              key={user.value}
                              src={user.avatarUrl || "/default-avatar.png"}
                              roundedCircle
                              width={28}
                              height={28}
                              title={user.label}
                              className="avatar-item"
                            />
                          )
                        )}
                      </div>
                    )
                  ) : (
                    <div className="spinner-container">
                      <div className="spinner"></div>
                      <p>Đang tải...</p>
                    </div>
                  )}
                </div>
                <hr />
                <div className="detail-item form-group">
                  <span className="detail-label">Ngày bắt đầu</span>

                  {isEditing ? (
                    <input
                      type="date"
                      name="startDate"
                      style={{ width: "150px" }}
                      value={formData.startDate}
                      onChange={handleFormChange}
                      disabled={!hasFullEditPermission}
                    />
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faCalendarAlt} className="me-2" />
                      {formatDate(taskDetail.startDate)}
                    </span>
                  )}
                </div>

                <div className="detail-item form-group">
                  <span className="detail-label">Ngày kết thúc</span>

                  {isEditing ? (
                    <input
                      type="date"
                      name="deadline"
                      style={{ width: "150px" }}
                      value={formData.deadline}
                      onChange={handleFormChange}
                      disabled={!hasFullEditPermission}
                    />
                  ) : (
                    <span>
                      <FontAwesomeIcon icon={faCalendarAlt} className="me-2" />
                      {formatDate(taskDetail.deadline)}
                    </span>
                  )}
                </div>

                <div className="detail-item form-group">
                  <span className="detail-label">Ghi chú</span>

                  {isEditing ? (
                    <textarea
                      type="text"
                      name="note"
                      style={{ width: "250px" }}
                      value={formData.note}
                      onChange={handleFormChange}
                      disabled={!hasFullEditPermission}
                    />
                  ) : (
                    <span>{taskDetail.note || "N/A"}</span>
                  )}
                </div>

                <div className="detail-item">
                  <span className="detail-label">Tạo</span>

                  <span>
                    {formatDate(taskDetail.createdAt)} bởi{" "}
                    {taskDetail.createdBy}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">Cập nhật</span>

                  {taskDetail.updatedAt ? (
                    <span>
                      {formatDate(taskDetail.updatedAt)} bởi{" "}
                      {taskDetail.updatedBy}
                    </span>
                  ) : (
                    <span>Chưa được cập nhật</span>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer-task-detail actions">
            {isApprovedAndCompleted && checkRestorePermission() && (
              <button
                className="btn-primary"
                onClick={() => handleRestoreTask(taskDetail.id)}
              >
                <FontAwesomeIcon icon={faCheck} /> Khôi phục
              </button>
            )}
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="btn btn-secondary"
            >
              <FontAwesomeIcon icon={faHistory} /> Lịch sử
            </button>

            {isEditing ? (
              <>
                <button
                  className="btn btn-danger"
                  size="sm"
                  onClick={handleCancel}
                >
                  <FontAwesomeIcon icon={faTimes} />
                  Hủy
                </button>

                <button
                  className="btn btn-primary"
                  size="sm"
                  onClick={handleSave}
                >
                  <FontAwesomeIcon icon={faSave} /> Lưu
                </button>
              </>
            ) : (
              taskCantBeEdited &&
              !onlyView && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn btn-primary"
                >
                  <FontAwesomeIcon icon={faPen} /> Chỉnh sửa
                </button>
              )
            )}
          </div>
          {isPendingApproval && (
            <div className="pending-approval-notice">
              <FontAwesomeIcon icon={faInfoCircle} />
              <span>
                Công việc này đang có một yêu cầu thay đổi và đang chờ được phê
                duyệt. Mọi chỉnh sửa tạm thời bị khóa.
              </span>
            </div>
          )}
        </div>
      </div>

      {taskDetail?.id && (
        <ModalAddTask
          show={showModalAddTask}
          onClose={() => setShowModalAddTask(false)}
          parentId={taskDetail.id}
          projectId={projectId}
          onTaskCreated={handleTaskCreated}
        />
      )}
      {taskDetail?.id && (
        <TaskHistory
          taskId={taskDetail.id}
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
        />
      )}
    </>,
    document.getElementById("modal-root")
  );
};

export default TaskDetail;
