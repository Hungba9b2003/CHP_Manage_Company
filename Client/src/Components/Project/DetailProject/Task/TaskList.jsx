import React, {
  useContext,
  useRef,
  useEffect,
  useState,
  useCallback,
} from "react";
import axios from "axios";
import { AppContext } from "../../../../Context/AppContext"; // cập nhật đường dẫn theo dự án của bạn
import { useParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import TaskDetail from "./TaskDetail";
import Image from "react-bootstrap/Image";
import AdvancedFilterPanel from "./AdvancedFilterPanel";
import {
  faEllipsisV,
  faEllipsisH,
  faTimesCircle,
  faAngleRight,
  faAngleDown,
  faPlus,
  faPen,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import TaskUserCell from "./TaskUserCell";
import MemberFilter from "./MemberFilter";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import ModalAddTask from "./ModalAddTask";
import Select from "react-select";
import { toast } from "react-toastify";

import UserSelect from "./UserSelect";
import NoteCell from "./NoteCell";
const formatDate = ([year, month, day]) => {
  const dd = String(day).padStart(2, "0");
  const mm = String(month).padStart(2, "0");
  return `${dd}/${mm}/${year}`;
};

const isOverdue = (deadline, status) => {
  // Nếu không có deadline hoặc đã hoàn thành thì không bị quá hạn
  if (!deadline || status === "Completed") {
    return false;
  }

  const today = new Date();
  // Đặt giờ về 0 để chỉ so sánh ngày, không so sánh thời gian trong ngày
  today.setHours(0, 0, 0, 0);

  // Lưu ý: tháng trong JavaScript Date object là 0-indexed (0-11)
  const [year, month, day] = deadline;
  const deadlineDate = new Date(year, month - 1, day);

  // Quá hạn nếu ngày hết hạn nhỏ hơn ngày hôm nay
  return deadlineDate < today;
};
const headingOptions = [
  { value: 0, label: "Heading 0", color: "#f0f0f0" },
  { value: 1, label: "Heading 1", color: "#ffe0e0" },
  { value: 2, label: "Heading 2", color: "#fff0b3" },
  { value: 3, label: "Heading 3", color: "#d0f0c0" },
  { value: 4, label: "Heading 4", color: "#d0e0f0" },
  { value: 5, label: "Heading 5", color: "#f0d0f0" },
  { value: 6, label: "Heading 6", color: "#f0f0a0" },
];

const taskRoleOptions = [
  { value: 0, label: "Người phê duyệt" },
  { value: 1, label: "Người phụ trách " },
  { value: 2, label: "Người giao" },
  { value: 3, label: "Người liên quan" },
];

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

const formatDateForInput = (dateArray) => {
  if (!dateArray || dateArray.length < 3) return "";
  const [year, month, day] = dateArray;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
};
const TaskList = () => {
  const { projectId } = useParams();

  const [role, setRole] = useState(null);
  const [filterParams, setFilterParams] = useState({
    projectId: projectId,
    taskRoleCodes: [],
    involvedUserIds: [],
    deadlineFrom: null,
    deadlineTo: null,
    statuses: [],
    page: 0,
    size: 10000, // Tăng size để lấy nhiều task hơn
  });
  const [dragOverTaskId, setDragOverTaskId] = useState(null);
  const [invalidDragId, setInvalidDragId] = useState(null);
  const [cancelDragTaskId, setCancelDragTaskId] = useState(null);
  const [editingCell, setEditingCell] = useState(null);
  const { API_BACK, accessToken, userInfor, projectInfor, setProjectId } =
    useContext(AppContext);
  const [tasks, setTasks] = useState([]);

  const [assigneeFilter, setAssigneeFilter] = useState([]);

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const wrapperRef = useRef(null);

  const [addingSubtaskForId, setAddingSubtaskForId] = useState(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const subtaskInputRef = useRef(null);

  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [currentParentTaskId, setCurrentParentTaskId] = useState(null);
  const [currentParentTitle, setCurrentParentTitle] = useState(null);

  // Người phụ trách công việc
  const formattedMembersOptions = members.map((member) => ({
    value: member.userId,
    label: member.userName,
    avatarUrl: member.avatarUrl,
  }));

  const handleTaskUpdated = (updatedPayload) => {
    if (updatedPayload.type === "statusChange") {
      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === updatedPayload.taskId
            ? { ...task, status: updatedPayload.status }
            : task
        )
      );
      return;
    }
    if (updatedPayload.type === "revert") {
      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === updatedPayload.taskId
            ? { ...task, status: "Đã giao", requestStatus: "Không xác định" }
            : task
        )
      );
      return;
    } else {
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          // Nếu không phải task cần cập nhật, trả về task cũ
          if (task.id !== updatedPayload.taskId) {
            return task;
          }

          // --- Bắt đầu quá trình cập nhật ---

          // 1. Helper function: Tìm thông tin chi tiết của thành viên từ userId trong mảng `members`
          const findMemberDetails = (userId) => {
            // Giả sử `members` là mảng permissions: [{ userId: 1, userName: '...', ... }]
            return (
              members.find((m) => Number(m.userId) === Number(userId)) || null
            );
          };

          // 2. Xây dựng mảng relatedUsers mới từ các mảng ID trong payload
          const newRelatedUsers = [];
          const roleMap = {
            approverIds: { role: 0, roleName: "APPROVER" },
            assigneeIds: { role: 1, roleName: "ASSIGNEE" },
            assignerIds: { role: 2, roleName: "ASSIGNER" },
            observerIds: { role: 3, roleName: "OBSERVER" },
          };

          // Lặp qua từng loại vai trò trong roleMap
          for (const key in roleMap) {
            // key sẽ là 'assigneeIds', 'assignerIds', ...
            if (updatedPayload[key] && Array.isArray(updatedPayload[key])) {
              updatedPayload[key].forEach((userId) => {
                const memberDetails = findMemberDetails(userId);
                if (memberDetails) {
                  newRelatedUsers.push({
                    userId: memberDetails.userId,
                    username: memberDetails.userName, // Sửa lại key cho đúng với dữ liệu members
                    fullName: memberDetails.userName, // Giả sử fullName giống userName nếu không có
                    avatarUrl: memberDetails.avatarUrl,
                    role: roleMap[key].role,
                    roleName: roleMap[key].roleName,
                  });
                }
              });
            }
          }

          // 3. Tìm đối tượng status đầy đủ từ statusId
          const statusObject = statusOptions.find(
            (s) => s.id === updatedPayload.status
          );

          // 4. Kết hợp lại để tạo task cuối cùng
          const updatedTask = {
            ...task, // Giữ lại các trường cũ không thay đổi (key, totalSubTasks, ...)

            // Cập nhật các trường có trong payload
            title: updatedPayload.title,
            content: updatedPayload.content,
            note: updatedPayload.note,
            startDate: updatedPayload.startDate, // Giả sử payload có định dạng đúng
            deadline: updatedPayload.deadline,

            // Cập nhật status và relatedUsers đã được xử lý
            status: statusObject ? statusObject.name : task.status,
            relatedUsers: newRelatedUsers,
          };

          return updatedTask;
        })
      );
    }
  };
  const [searchQuery, setSearchQuery] = useState("");
  const openCreateMainTaskModal = () => {
    setCurrentParentTaskId(null);
    setCurrentParentTitle(null);
    setShowCreateTaskModal(true);
  };
  const handleSelectTask = (taskId) => {
    setSelectedTaskId(taskId);
    setShowDetailModal(true);
  };

  const getUsersByRole = (users, roleName) => {
    if (!users || !Array.isArray(users)) {
      return [];
    }
    return users.filter((user) => user.roleName === roleName);
  };
  // Function to open the modal for creating a subtask
  const openCreateSubtaskModal = (parentId, parentTitle) => {
    setCurrentParentTitle(parentTitle);
    setCurrentParentTaskId(parentId);
    setShowCreateTaskModal(true);
  };
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const handleClickOutside = (e) => {
    if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
      setIsAdding(false);
      setTitle("");
    }
  };

  useEffect(() => {
    const handleClickOutsideSubtask = (e) => {};
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("mousedown", handleClickOutsideSubtask);
    return () => {
      document.removeEventListener("mousedown", handleClickOutsideSubtask);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      let response;

      if (isCurrentlyFiltering) {
        let apiParams = { ...filterParams }; // Bắt đầu với tất cả params

        // 1. Định dạng lại ngày tháng (nếu có)
        if (apiParams.deadlineFrom) {
          apiParams.deadlineFrom = apiParams.deadlineFrom
            .toISOString()
            .split("T")[0];
        }
        if (apiParams.deadlineTo) {
          apiParams.deadlineTo = apiParams.deadlineTo
            .toISOString()
            .split("T")[0];
        }

        // --- NEW: LỌC BỎ CÁC THAM SỐ RỖNG ---
        const cleanedApiParams = Object.entries(apiParams).reduce(
          (acc, [key, value]) => {
            // Điều kiện để GIỮ LẠI một key:
            // - Value không phải là null hoặc undefined
            // - Value không phải là chuỗi rỗng ""
            // - Nếu là mảng, thì không được rỗng
            const isNullOrUndefined = value === null || value === undefined;
            const isEmptyString =
              typeof value === "string" && value.trim() === "";
            const isEmptyArray = Array.isArray(value) && value.length === 0;
            if (!isNullOrUndefined && !isEmptyString && !isEmptyArray) {
              acc[key] = value; // Nếu hợp lệ, thêm vào object mới
            }

            return acc;
          },
          {}
        );

        response = await axios.post(
          `${API_BACK}/tasks/filterTask`,
          cleanedApiParams,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );

        setTasks(response.data.data.data || []);
      } else {
        // Nếu không lọc, tải cấu trúc cây như cũ
        response = await axios.get(
          `${API_BACK}/tasks/project/${projectId}/parentTasks`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        const initialTasks = (response.data.data || []).map((task) => ({
          ...task,
          parentId: null,
        }));
        setTasks(sortTasksFlatten(initialTasks));
      }
    } catch (err) {
      console.error("Lỗi khi gọi API công việc:", err);
      const errorMessage =
        err?.response?.data?.message || "Lỗi khi tải công việc.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [API_BACK, accessToken, projectId, filterParams]);
  const isCurrentlyFiltering =
    !!(filterParams.taskRoleCodes?.length > 0) ||
    !!(filterParams.involvedUserIds?.length > 0) ||
    !!(filterParams.statuses?.length > 0) ||
    !!filterParams.deadlineFrom || // Dùng !! để ép về boolean
    !!filterParams.deadlineTo;
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    // Lấy trạng thái đã được xác định từ onDragUpdate (giả sử bạn đã có logic này)
    // isReparenting sẽ là true nếu người dùng đang muốn thả task này vào làm con của task khác
    const isReparenting = dragOverTaskId !== null;
    const isInvalid = invalidDragId !== null;

    // Reset các trạng thái trực quan
    setDragOverTaskId(null);
    setInvalidDragId(null);

    // 1. Kiểm tra các điều kiện cơ bản để hủy hành động
    if (!destination || isInvalid) {
      return;
    }
    if (source.index === destination.index && !isReparenting) {
      return;
    }

    // Luôn dùng renderTasks() để lấy đúng đối tượng task dựa trên index
    const visibleTasks = renderTasks();
    const movedTask = visibleTasks.find((t) => t.id.toString() === draggableId);
    if (!movedTask) return;

    // ===================================================================================
    // TRƯỜNG HỢP A: "CHO VÀO CHA KHÁC" (REPARENTING)
    // Xử lý khi người dùng muốn biến một task thành con của task khác.
    // ===================================================================================
    if (isReparenting) {
      const newParentId = dragOverTaskId; // ID của cha mới lấy từ state

      // Tìm vị trí cuối cùng trong danh sách con của cha mới
      const childrenOfNewParent = tasks.filter(
        (t) => t.parentId === newParentId
      );
      const lastChild = childrenOfNewParent.sort(
        (a, b) => b.position - a.position
      )[0];
      const newPosition = (lastChild ? lastChild.position : 0) + 1.0;

      updateTaskPosition(movedTask.id, newPosition, newParentId);
    }
    // ===================================================================================
    // TRƯỜNG HỢP B: "THAY ĐỔI VỊ TRÍ" (REORDERING)
    // Xử lý cả hai trường hợp: cùng cha và khác cha một cách thống nhất.
    // ===================================================================================
    else {
      // Xác định cha mới và các "anh em" dựa trên vị trí thả cuối cùng
      const destinationTask = visibleTasks[destination.index];
      const newParentId = destinationTask.parentId; // Cha mới chính là cha của task ở vị trí đích

      // Lọc ra danh sách các "anh em" ở đích đến (không bao gồm chính task đang kéo)
      const siblingTasks = tasks
        .filter((t) => t.parentId === newParentId && t.id !== movedTask.id)
        .sort((a, b) => a.position - b.position);

      // Chèn task đang kéo vào vị trí mới trong danh sách "anh em" để tính toán
      // Tìm index thực sự trong danh sách siblings
      let newIndexInSiblingsList = siblingTasks.findIndex(
        (t) => t.id === destinationTask.id
      );

      if (source.index < destination.index) {
        // Nếu kéo xuống, chèn vào sau destinationTask
        newIndexInSiblingsList += 1;
      }

      siblingTasks.splice(newIndexInSiblingsList, 0, movedTask);

      // Tính toán lại vị trí `position` mới dựa vào các task liền kề
      const prevTask = siblingTasks[newIndexInSiblingsList - 1] || null;
      const nextTask = siblingTasks[newIndexInSiblingsList + 1] || null;

      let newPosition;
      if (!prevTask) {
        // Kéo lên đầu danh sách
        newPosition = (nextTask?.position || 1) / 2.0;
      } else if (!nextTask) {
        // Kéo xuống cuối danh sách
        newPosition = prevTask.position + 1.0;
      } else {
        // Kéo vào giữa
        newPosition = (prevTask.position + nextTask.position) / 2.0;
      }

      await updateTaskPosition(movedTask.id, newPosition, newParentId);
    }
  };

  // Hàm helper để tránh lặp code (bạn có thể đặt hàm này bên ngoài handleDragEnd)
  const updateTaskPosition = async (taskId, newPosition, newParentId) => {
    // Cập nhật giao diện ngay lập tức (Optimistic Update)
    if (
      !isTaskHasChildren(
        tasks.some((t) => t.parentId === newParentId).id,
        tasks
      ) === null &&
      newParentId !== null
    ) {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === tasks.some((t) => t.parentId === newParentId).id
            ? { ...task, hasChildren: false }
            : task
        )
      );
    }
    let updatedTasks = tasks.map((task) =>
      task.id === taskId
        ? { ...task, parentId: newParentId, position: newPosition }
        : task
    );

    if (newParentId !== null) {
      updatedTasks = updatedTasks.map((task) =>
        task.id === newParentId ? { ...task, hasChildren: true } : task
      );
    }

    // Sắp xếp lại toàn bộ danh sách để hiển thị đúng
    setTasks(() => {
      return sortTasksFlatten(updatedTasks);
    });

    if (isTaskHasChildren(newParentId, tasks) === null) {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === newParentId ? { ...task, hasChildren: false } : task
        )
      );
    }
    if (newParentId == null) {
      try {
        await axios.patch(
          `${API_BACK}/tasks/positions`,

          [{ taskId: taskId, newPosition: newPosition }],

          {
            headers: {
              Authorization: `Bearer ${accessToken}`,

              "Content-Type": "application/json",
            },
          }
        );
      } catch (error) {
        // alert("Không thể cập nhật vị trí của công việc.");
        console.error("Lỗi cập nhật vị trí:", error);
        const errorMessage =
          error?.response?.data?.message ||
          "Không thể cập nhật vị trí của công việc.";
        toast.error(errorMessage);
      }
      return;
    }
    // Gọi API để cập nhật backend
    try {
      await axios.patch(
        `${API_BACK}/tasks/${taskId}/structure`,
        {
          newPosition: newPosition,
          newParentId: newParentId,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
    } catch (error) {
      console.error("Lỗi cập nhật vị trí và cha của task:", error);
      // alert("Không thể cập nhật vị trí của công việc.");
      const errorMessage =
        error?.response?.data?.message ||
        "Không thể cập nhật vị trí của công việc.";
      toast.error(errorMessage);
    }
  };
  const fetchRoleProject = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/projects/${projectId}/my-role`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      setRole(response.data.data.role);
    } catch (error) {
      setRole("Không xác định");
      // alert("Đã có lỗi: " + error.response?.data?.message);
      const errorMessage =
        error?.response?.data?.message ||
        "Đã có lỗi khi lấy vai trò của dự án.";
      toast.error(errorMessage);
    }
  };
  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);
  useEffect(() => {
    if (userInfor) {
      if (!userInfor.roles.find((role) => role.roleName === "ADMIN")) {
        fetchRoleProject();
      } else {
        setRole("ADMIN");
      }
    }
  }, [userInfor]);

  // HÀM 1: KIỂM TRA QUYỀN CHUNG (Sửa, Xóa, Kéo-thả)
  const checkPermission = (task) => {
    // Trưởng dự án luôn có quyền
    if (role === "0" || role === "1") {
      return true;
    }
    if (userInfor.roles.find((role) => role.roleName === "ADMIN")) {
      return true;
    }
    if (!task || !Array.isArray(task.relatedUsers)) {
      return false;
    }

    // Các vai trò có quyền chỉnh sửa chung
    const rolesCanChange = ["ASSIGNER", "APPROVER"];

    // SỬA LỖI NHỎ: userInfor.userId -> userInfor.id (dựa theo context chung)
    return task.relatedUsers.some(
      (user) =>
        user.userId === userInfor.userId &&
        rolesCanChange.includes(user.roleName)
    );
  };

  // HÀM 2: KIỂM TRA QUYỀN SỬA TRẠNG THÁI (Thêm "ASSIGNEE")
  const checkStatusPermission = (task) => {
    // Trưởng dự án hoặc Admin luôn có quyền
    if (
      role === "Trưởng dự án" ||
      role === "Project Manager" ||
      userInfor.roles.find((role) => role.roleName === "ADMIN")
    ) {
      return true;
    }
    if (!task || !Array.isArray(task.relatedUsers)) {
      return false;
    }

    // Các vai trò có quyền sửa trạng thái
    const rolesCanChangeStatus = ["ASSIGNER", "APPROVER", "ASSIGNEE"];

    return task.relatedUsers.some(
      (user) =>
        user.userId === userInfor.userId &&
        rolesCanChangeStatus.includes(user.roleName)
    );
  };

  const toggleExpand = async (taskId) => {
    const isExpanded = expandedIds.includes(taskId);
    if (isExpanded) {
      setExpandedIds((prev) => prev.filter((id) => id !== taskId));
    } else {
      // Nếu chưa load children của taskId thì gọi API
      const hasLoadedChildren = tasks.some((t) => t.parentId === taskId);
      if (!hasLoadedChildren) {
        try {
          const res = await axios.get(
            `${API_BACK}/tasks/parent/${taskId}/childrenTasks`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
            }
          );
          setTasks((prev) => {
            const newTasks = (res.data.data || []).map((task) => ({
              ...task,
              parentId: taskId,
            }));
            return sortTasksFlatten([...prev, ...newTasks]);
          });
        } catch (err) {
          console.error("Lỗi tải task con", err);
          const errorMessage =
            err?.response?.data?.message || "Lỗi khi tải công việc con.";
          toast.error(errorMessage);
        }
      }

      setExpandedIds((prev) => [...prev, taskId]);
    }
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

  const sortTasksFlatten = (taskList) => {
    const taskMap = new Map();
    taskList.forEach((task) => {
      const key = task.parentId ?? null;

      if (!taskMap.has(key)) taskMap.set(key, []);

      taskMap.get(key).push(task);
    });
    taskMap.forEach((children) => {
      children.sort((a, b) => a.position - b.position);
    });
    const result = [];

    const visited = new Set();

    const dfs = (parentId = null) => {
      const children = taskMap.get(parentId) || [];
      for (const child of children) {
        if (visited.has(child.id)) {
          console.warn("⚠️ Vòng lặp phát hiện tại task id =", child.id);

          continue;
        }

        visited.add(child.id);

        result.push(child);

        dfs(child.id);
      }
    };

    dfs();

    return result;
  };
  // Hàm tiện ích: Kiểm tra xem taskId có phải là tổ tiên của potentialChildId không.
  // Điều này ngăn việc bạn kéo một task cha vào làm con của chính nó.
  const isTaskHasChildren = (taskId, allTasks) => {
    return allTasks.some((task) => task.parentId === taskId);
  };
  const handleTaskCreated = (newTask) => {
    setTasks((previousTasks) => [...previousTasks, newTask]);
    if (newTask.parentId !== null) {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === newTask.parentId ? { ...task, hasChildren: true } : task
        )
      );
    }
    sortTasksFlatten(tasks);
  };
  const handleDragUpdate = (update) => {
    const { destination, draggableId } = update;

    // Xử lý khi kéo ra ngoài
    if (!destination) {
      setInvalidDragId(draggableId);
      setDragOverTaskId(null);
      return;
    }

    // Reset trạng thái khi kéo vào trong
    setInvalidDragId(null);
    setDragOverTaskId(null);

    const visibleTasks = renderTasks();
    const draggedTask = visibleTasks.find(
      (t) => t.id.toString() === draggableId
    );
    const overTask = visibleTasks[destination.index];

    if (!draggedTask || !overTask || draggedTask.id === overTask.id) return;

    // --- BỘ QUY TẮC ---
    // 1. Quy tắc tạo "Vùng 1" (Thả Lên Trên)
    // Nếu kéo H2 qua H1, kích hoạt trạng thái "tạo con"
    if (draggedTask.heading === overTask.heading + 1) {
      setDragOverTaskId(overTask.id);
      return;
    }

    // 2. Quy tắc cho "Vùng 2" (Thả Vào Giữa)
    // Nếu kéo các task cùng cấp, đây là hành động sắp xếp hợp lệ
    if (draggedTask.heading === overTask.heading) {
      return; // Hợp lệ, không cần làm gì thêm
    }

    // 3. Các trường hợp còn lại -> không hợp lệ
    setInvalidDragId(draggableId);
  };
  const renderTasks = (parentId = null, depth = 0, visibleTasks = []) => {
    const children = tasks.filter((t) => t.parentId === parentId);
    children.forEach((task) => {
      visibleTasks.push({ ...task, depth });

      if (expandedIds.includes(task.id) || searchQuery.trim() !== "") {
        renderTasks(task.id, depth + 1, visibleTasks);
      }
    });
    return visibleTasks;
  };

  function getTaskLevel(task, allTasks) {
    let level = 0;
    let current = task;
    while (current?.parentId) {
      level++;
      current = allTasks.find((t) => t.id === current.parentId);
    }
    return level;
  }
  const getIndentLevel = (task, allTasks, level = 1) => {
    const parent = allTasks.find((t) => t.id === task.parentId);
    return parent ? getIndentLevel(parent, allTasks, level + 1) : level;
  };

  const handleDeleteTask = async (taskId) => {
    const taskToDelete = tasks.find((t) => t.id === taskId);
    if (!taskToDelete) return;

    // Hỏi xác nhận trước khi xóa
    const isConfirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa công việc "${taskToDelete.title}" không? Hành động này cũng sẽ xóa tất cả các công việc con.`
    );

    if (isConfirmed) {
      try {
        // Gọi API để xóa trên server
        await axios.delete(`${API_BACK}/tasks/${taskId}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        // Cập nhật lại giao diện (State)
        setTasks((currentTasks) => {
          const tasksById = new Map(currentTasks.map((t) => [t.id, t]));
          const tasksToRemove = new Set();

          // Hàm đệ quy để tìm tất cả các descendant cần xóa
          const findDescendants = (id) => {
            tasksToRemove.add(id);
            currentTasks.forEach((t) => {
              if (t.parentId === id) {
                findDescendants(t.id);
              }
            });
          };

          findDescendants(taskId);

          // Lọc ra các task không bị xóa
          let remainingTasks = currentTasks.filter(
            (t) => !tasksToRemove.has(t.id)
          );

          // Cập nhật lại cờ `hasChildren` cho cha của task vừa bị xóa (nếu có)
          if (taskToDelete.parentId) {
            const parentHasOtherChildren = remainingTasks.some(
              (t) => t.parentId === taskToDelete.parentId
            );
            remainingTasks = remainingTasks.map((t) =>
              t.id === taskToDelete.parentId
                ? { ...t, hasChildren: parentHasOtherChildren }
                : t
            );
          }

          // alert("Xóa công việc thành công!");
          toast.success("Xóa công việc thành công!");
          return remainingTasks;
        });
      } catch (err) {
        console.error("Lỗi khi xóa công việc:", err);
        // alert("Đã có lỗi xảy ra, không thể xóa công việc.");
        const errorMessage =
          err?.response?.data?.message ||
          "Đã có lỗi xảy ra, không thể xóa công việc.";
        toast.error(errorMessage);
      }
    }
  };

  // --- START: Logic lọc công việc để hiển thị ---
  const getVisibleTasks = () => {
    // 1. Lấy danh sách các task sẽ hiển thị dựa trên trạng thái expand/collapse
    let allVisibleTasks = renderTasks();

    // --- BƯỚC LỌC MỚI THEO ASSIGNEE ---
    if (assigneeFilter.length > 0) {
      const targetRoles = ["ASSIGNEE", "ASSIGNER", "APPROVER", "OBSERVER"];

      allVisibleTasks = allVisibleTasks.filter((task) =>
        task.relatedUsers?.some(
          (user) =>
            // Kiểm tra xem vai trò của người dùng có nằm trong mảng targetRoles không
            targetRoles.includes(user.roleName) &&
            // và userId của họ có nằm trong danh sách filter không
            assigneeFilter.includes(user.userId)
        )
      );
    }

    // --- KẾT THÚC BƯỚC LỌC MỚI ---

    // 2. Nếu không có query tìm kiếm, trả về danh sách đã lọc theo assignee
    if (!searchQuery.trim()) {
      return allVisibleTasks;
    }

    const lowerCaseQuery = searchQuery.toLowerCase();
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const visibleIds = new Set();

    // 3. Tìm tất cả các task khớp với query
    const matchingTasks = tasks.filter((task) =>
      task.title.toLowerCase().includes(lowerCaseQuery)
    );

    // 4. Đối với mỗi task khớp, thêm ID của nó và tất cả các ID cha vào một Set
    matchingTasks.forEach((task) => {
      let current = task;
      while (current) {
        visibleIds.add(current.id);
        current = taskMap.get(current.parentId);
      }
    });

    // 5. Lọc danh sách `allVisibleTasks` ban đầu để chỉ giữ lại những task có ID trong Set
    return allVisibleTasks.filter((task) => visibleIds.has(task.id));
  };

  const finalTasksToRender = isCurrentlyFiltering
    ? tasks.filter((task) =>
        task.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : renderTasks();

  const handleFilterByAssignee = (userId) => {
    // Nếu userId là null (từ nút "All"), xóa tất cả bộ lọc
    if (userId === null) {
      setAssigneeFilter([]);
      return;
    }

    // Cập nhật mảng các ID được chọn
    setAssigneeFilter((prevSelectedIds) => {
      if (prevSelectedIds.includes(userId)) {
        // Nếu ID đã được chọn, loại bỏ nó khỏi mảng
        return prevSelectedIds.filter((id) => id !== userId);
      } else {
        // Nếu ID chưa được chọn, thêm nó vào mảng
        return [...prevSelectedIds, userId];
      }
    });
  };

  // Bên trong component TaskList, thay thế hàm handleChangeRoleOfTask cũ bằng hàm này

  const handleUsersInRoleChange = async (
    taskId,
    roleName,
    roleId,
    selectedOptions
  ) => {
    const confirm = window.confirm(
      `Bạn có chắc chắn muốn cập nhật người dùng trong vai trò "${roleName}" cho
      công việc này không?`
    );
    if (!confirm) {
      return;
    }
    const userIds = selectedOptions
      ? selectedOptions.map((opt) => opt.value)
      : [];
    if (!userIds || userIds.length === 0) {
      // alert("Vui lòng chọn ít nhất một người dùng.");
      toast.warn("Vui lòng chọn ít nhất một người dùng.");
      return;
    }
    const originalTasks = tasks;
    // Cập nhật giao diện trước
    setTasks((prevTasks) =>
      prevTasks.map((task) => {
        if (task.id === taskId) {
          const otherUsers = task.relatedUsers.filter(
            (u) => u.roleName !== roleName
          );
          const newUsersForRole = members.filter((m) =>
            userIds.includes(m.userId)
          );
          const updatedRelatedUsers = [
            ...otherUsers,
            ...newUsersForRole.map((u) => ({ ...u, roleName: roleName })),
          ];
          return { ...task, relatedUsers: updatedRelatedUsers };
        }
        return task;
      })
    );

    // Gọi API để lưu thay đổi
    try {
      await axios.post(
        `${API_BACK}/tasks/assignUserTask`,
        {
          taskId: taskId,
          role: roleId,
          userIds: userIds,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      // alert("Cập nhật thành công!"); // Có thể bỏ alert để trải nghiệm mượt hơn
      toast.success("Cập nhật thành công!");
    } catch (error) {
      console.error(`Lỗi khi cập nhật vai trò ${roleName}:`, error);
      // alert("Cập nhật thất bại, vui lòng thử lại.");
      const errorMessage =
        error?.response?.data?.message ||
        "Cập nhật thất bại, vui lòng thử lại.";
      toast.error(errorMessage);
      setTasks(originalTasks);
      // Cần có logic rollback nếu API lỗi, nhưng để đơn giản ta tạm bỏ qua
    }
  };

  const handleChangePartOfTask = async (
    taskId,
    newStatusId,
    statusName,
    startDate,
    deadline,
    note
  ) => {
    const confirm = window.confirm(
      `Bạn có chắc chắn muốn thay đổi trạng thái công việc này không?`
    );
    if (!confirm) {
      return;
    }

    try {
      const response = await axios.patch(
        `${API_BACK}/tasks/${taskId}/part-information`,
        {
          status: newStatusId,
          startDate: formatDateForInput(startDate),
          deadline: formatDateForInput(deadline),
          note: note,
        },
        {
          params: {
            taskId: taskId,
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      // alert("Cập nhật trạng thái thành công");
      toast.success("Cập nhật trạng thái thành công!");
      // Cập nhật lại task trong state
      setTasks((prevTasks) =>
        prevTasks.map((task) => {
          if (task.id !== taskId) return task;

          return {
            ...task,
            status: statusName,
          };
        })
      );
    } catch (error) {
      // alert(
      //   "Không thể cập nhật trạng thái của công việc. " +
      //     error.response.data.message
      // );
      const errorMessage =
        error?.response?.data?.message ||
        "Không thể cập nhật trạng thái của công việc.";
      toast.error(errorMessage);
    }
  };

  const formattedStatusOptions = statusOptions.map((status) => ({
    value: status.id, // 'value' for internal use (what gets stored)
    label: status.name, // 'label' for display in the dropdown
    bgColor: status.bgColor, // Pass along for custom styling
    textColor: status.textColor, // Pass along for custom styling
  }));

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
  const getSelectValueForStatus = (currentStatus) => {
    return formattedStatusOptions.find(
      (option) => option.label === currentStatus
    );
  };

  // Hàm cập nhật bộ lọc linh hoạt
  // NEW: Hàm cập nhật bộ lọc linh hoạt
  const handleFilterChange = (filterName, value) => {
    setFilterParams((prevParams) => ({
      ...prevParams,
      [filterName]: value,
      page: 0, // Reset về trang đầu tiên khi thay đổi bộ lọc
    }));
  };
  if (!userInfor || !tasks) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Đang tải...</p>
      </div>
    );
  }

  const getMultiSelectMemberValues = (memberIdsArray) => {
    // Nếu đầu vào không phải là một mảng hợp lệ, trả về mảng rỗng
    if (!memberIdsArray || !Array.isArray(memberIdsArray)) {
      return [];
    }

    // Lọc qua danh sách tất cả member (đã được format)
    // và chỉ giữ lại những object nào có `value` (tức là userId)
    // nằm trong mảng memberIdsArray được truyền vào.
    return formattedMembersOptions.filter((option) =>
      memberIdsArray.includes(option.value)
    );
  };
  if (role === "Không xác định") {
    return (
      <div className="spinner-container">
        <p>Bạn không có quyền truy cập tài nguyên này</p>
      </div>
    );
  }
  return (
    <>
      <div className="task-list-container">
        <div className="component-header">
          {/* <div
            className="search-container_header"
            style={{ maxWidth: "200px", minWidth: "200px" }}
          >
            <span className="search-icon_header">
              <i className="fi fi-br-search"></i>
            </span>
            <input
              className="search-container_header_input"
              placeholder="Tìm tên công việc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div> */}
          <AdvancedFilterPanel
            members={members}
            filterParams={filterParams}
            onFilterChange={handleFilterChange}
            statusOptions={statusOptions.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
            taskRoleOptions={taskRoleOptions}
          />
        </div>
        {loading ? (
          <div className="spinner-container">
            <div className="spinner"></div>
            <p>Đang tải...</p>
          </div>
        ) : (
          <div style={{ padding: "20px 20px 0px 20px" }}>
            <div className="scroll-wrapper">
              <div
                className="task-header-row"
                style={{ fontSize: "15px", fontWeight: "bold" }}
              >
                <div
                  className="task-col col-drag sticky-col sticky-col-1"
                  style={{
                    backgroundColor: "#007bff",
                    color: "white",
                    left: "0px",
                  }}
                >
                  Nút
                </div>

                <div className="task-col col-heading">Heading</div>
                <div className="task-col col-status">Key</div>
                <div
                  className="task-col col-title sticky-col sticky-col-2"
                  style={{
                    backgroundColor: "#007bff",
                    color: "white",
                    left: "100px",
                  }}
                >
                  Tên công việc
                </div>
                <div className="task-col col-progress">Tiến độ</div>
                <div className="task-col col-status">Trạng thái</div>
                <div className="task-col col-user">Người phụ trách</div>
                <div className="task-col col-user">Người Giao</div>
                <div className="task-col col-user">
                  Người kiểm tra/phê duyệt
                </div>
                <div className="task-col col-user ">Người liên quan</div>
                <div className="task-col col-date">Ngày bắt đầu</div>
                <div className="task-col col-date">Ngày kết thúc</div>
                <div className="task-col col-note">Ghi chú</div>
              </div>
              {finalTasksToRender.length > 0 ? (
                <DragDropContext
                  onDragEnd={handleDragEnd}
                  onDragUpdate={handleDragUpdate}
                >
                  <Droppable droppableId="tasks">
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.droppableProps}>
                        {finalTasksToRender.map((task, index) => {
                          const isPendingApproval =
                            task.requestStatus === "Đang chờ duyệt";
                          const hasPermission = checkPermission(task);
                          const canChangeStatus = checkStatusPermission(task);
                          const shouldBeDisabledForDrag =
                            isCurrentlyFiltering || searchQuery.trim() !== "";

                          return (
                            <React.Fragment key={task.id}>
                              <Draggable
                                draggableId={task.id.toString()}
                                index={index}
                                isDragDisabled={shouldBeDisabledForDrag}
                              >
                                {(provided) => (
                                  <div
                                    className={`task-row ${
                                      dragOverTaskId === task.id
                                        ? "is-drop-over"
                                        : ""
                                    } ${
                                      isPendingApproval
                                        ? "is-pending-approval"
                                        : "" // Thêm class mới
                                    }`}
                                    title={
                                      // Thêm tooltip
                                      isPendingApproval
                                        ? "Công việc đang trong quá trình phê duyệt, thao tác bị hạn chế."
                                        : ""
                                    }
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    style={provided.draggableProps.style}
                                  >
                                    <div
                                      style={{
                                        minWidth: "100px",
                                        alignItems: "center",
                                      }}
                                      className="task-col col-drag sticky-col sticky-col-1"
                                      {...provided.dragHandleProps}
                                    >
                                      {invalidDragId === task.id.toString() && (
                                        <span
                                          style={{
                                            color: "red",
                                            marginRight: "5px",
                                          }}
                                        >
                                          <FontAwesomeIcon
                                            icon={faTimesCircle}
                                          />
                                        </span>
                                      )}

                                      {!searchQuery.trim() &&
                                        !isCurrentlyFiltering &&
                                        assigneeFilter.length === 0 && (
                                          <FontAwesomeIcon
                                            icon={faEllipsisV}
                                            style={{ marginRight: "8px" }}
                                          />
                                        )}
                                      {hasPermission && (
                                        <button
                                          className="btn-edit-task"
                                          style={{
                                            backgroundColor: "transparent",
                                            border: "none",
                                            cursor: "pointer",
                                            verticalAlign: "middle",
                                          }}
                                          disabled={isPendingApproval}
                                          onClick={() =>
                                            handleDeleteTask(task.id)
                                          }
                                          title="Xóa công việc"
                                        >
                                          <FontAwesomeIcon icon={faTrash} />
                                        </button>
                                      )}
                                      {task.hasChildren &&
                                        !shouldBeDisabledForDrag && (
                                          <button
                                            onClick={() =>
                                              toggleExpand(task.id)
                                            }
                                            style={{
                                              background: "none",
                                              border: "none",
                                              cursor: "pointer",
                                              verticalAlign: "middle",
                                            }}
                                          >
                                            <FontAwesomeIcon
                                              icon={
                                                expandedIds.includes(task.id)
                                                  ? faAngleDown
                                                  : faAngleRight
                                              }
                                            />
                                          </button>
                                        )}

                                      <button
                                        className="btn-add-subtask  hidden-on-row"
                                        onClick={() =>
                                          openCreateSubtaskModal(
                                            task.id,
                                            task.title
                                          )
                                        }
                                        disabled={isPendingApproval}
                                        title="Thêm công việc con"
                                      >
                                        <FontAwesomeIcon icon={faPlus} />
                                      </button>
                                    </div>
                                    <div className="task-col col-heading">
                                      <span
                                        className="heading-label"
                                        style={{
                                          fontWeight: "bold",
                                          backgroundColor:
                                            headingOptions.find(
                                              (h) => h.value === task.heading
                                            )?.color ?? "#e0e0e0",
                                        }}
                                      >
                                        {
                                          headingOptions.find(
                                            (h) => h.value === task.heading
                                          )?.label
                                        }
                                      </span>
                                    </div>
                                    <div
                                      className="task-col col-status"
                                      onClick={() => {
                                        setSelectedTaskId(task.id);
                                        setShowDetailModal(true);
                                      }}
                                    >
                                      <span style={{ fontWeight: "bold" }}>
                                        {task.key}
                                      </span>
                                    </div>
                                    <div
                                      className="task-col col-title sticky-col sticky-col-2"
                                      style={{
                                        fontWeight:
                                          task.parentId == null
                                            ? "bold"
                                            : "normal",
                                        paddingLeft: `${
                                          getIndentLevel(task, renderTasks()) *
                                          20
                                        }px`,
                                        cursor: "pointer",
                                        left: "100px" /* Set 'left' explicitly */,
                                      }}
                                      title={`${task.title}`}
                                      onClick={() => {
                                        setSelectedTaskId(task.id);
                                        setShowDetailModal(true);
                                      }}
                                    >
                                      {task.title.length > 100
                                        ? `${task.title.slice(0, 100)}...`
                                        : task.title}
                                    </div>
                                    <div className="task-col col-progress">
                                      <div
                                        style={{
                                          // Các style cố định
                                          padding: "5px 12px",

                                          width: "100px",
                                          borderRadius: "20px",
                                          fontWeight: "bold",
                                          textAlign: "center",
                                          display: "inline-block",
                                          border: "none", // Bỏ border nếu có vì màu nền đã đủ nổi bật

                                          // Gộp style điều kiện với MÀU ĐẬM HƠN
                                          ...(task.totalSubTasks > 0 &&
                                          task.completedSubTasks ===
                                            task.totalSubTasks
                                            ? {
                                                // Style cho HOÀN THÀNH
                                                backgroundColor: "#28a745", // Xanh lá cây đậm
                                                color: "#FFFFFF", // Chữ trắng
                                              }
                                            : {
                                                // Style cho CHƯA HOÀN THÀNH
                                                backgroundColor: "#ffc107", // Vàng đậm (màu warning)
                                                color: "#212529", // Chữ màu gần đen cho dễ đọc
                                              }),
                                        }}
                                      >
                                        {`${task.completedSubTasks}/${task.totalSubTasks}`}
                                      </div>
                                    </div>
                                    <div
                                      className="task-col col-status"
                                      style={{}}
                                    >
                                      {false ? (
                                        <Select
                                          menuPlacement="auto"
                                          menuPosition="fixed"
                                          classNamePrefix="status-select"
                                          options={formattedStatusOptions}
                                          value={getSelectValueForStatus(
                                            task.status
                                          )}
                                          isDisabled={isPendingApproval}
                                          onChange={(selectedOption) =>
                                            handleChangePartOfTask(
                                              task.id,
                                              selectedOption?.value,
                                              selectedOption?.label,
                                              task.startDate,
                                              task.deadline,
                                              task.note
                                            )
                                          }
                                          styles={customStyles}
                                          menuPortalTarget={document.body}
                                        />
                                      ) : (
                                        <span
                                          className="status-label-static"
                                          style={{
                                            backgroundColor:
                                              getSelectValueForStatus(
                                                task.requestStatus ===
                                                  "Đang chờ duyệt"
                                                  ? "Đang chờ duyệt"
                                                  : task.status
                                              )?.bgColor,
                                            color: getSelectValueForStatus(
                                              task.requestStatus ===
                                                "Đang chờ duyệt"
                                                ? "Đang chờ duyệt"
                                                : task.status
                                            )?.textColor,
                                            padding: "5px 12px",
                                            borderRadius: "16px",
                                            fontWeight: "bold",
                                            display: "inline-block",
                                          }}
                                        >
                                          {task.requestStatus ===
                                          "Đang chờ duyệt"
                                            ? "Đang chờ duyệt"
                                            : task.status}
                                        </span>
                                      )}
                                    </div>

                                    {/* === CỘT NGƯỜI PHỤ TRÁCH (ASSIGNEE) - ĐÃ THAY ĐỔI === */}
                                    <TaskUserCell
                                      members={members}
                                      task={task}
                                      isDisabled={
                                        isPendingApproval ||
                                        !hasPermission ||
                                        (task.status === "Đã hoàn thành" &&
                                          task.requestStatus === "Đã phê duyệt")
                                      }
                                      roleName="ASSIGNEE"
                                      roleId={1}
                                      hasPermission={hasPermission}
                                      editingCell={editingCell}
                                      setEditingCell={setEditingCell}
                                      formattedMembersOptions={
                                        formattedMembersOptions
                                      }
                                      getMultiSelectMemberValues={
                                        getMultiSelectMemberValues
                                      }
                                      handleUsersInRoleChange={
                                        handleUsersInRoleChange
                                      }
                                    />

                                    {/* === CỘT NGƯỜI GIAO (ASSIGNER) - ĐÃ THAY ĐỔI === */}
                                    <TaskUserCell
                                      members={members}
                                      task={task}
                                      roleName="ASSIGNER"
                                      roleId={2}
                                      isDisabled={
                                        isPendingApproval || !hasPermission
                                      }
                                      hasPermission={hasPermission}
                                      editingCell={editingCell}
                                      setEditingCell={setEditingCell}
                                      formattedMembersOptions={
                                        formattedMembersOptions
                                      }
                                      getMultiSelectMemberValues={
                                        getMultiSelectMemberValues
                                      }
                                      handleUsersInRoleChange={
                                        handleUsersInRoleChange
                                      }
                                    />

                                    {/* === CỘT NGƯỜI PHÊ DUYỆT (APPROVER) - ĐÃ THAY ĐỔI === */}
                                    <TaskUserCell
                                      members={members}
                                      task={task}
                                      roleName="APPROVER"
                                      roleId={0}
                                      isDisabled={
                                        isPendingApproval || !hasPermission
                                      }
                                      hasPermission={hasPermission}
                                      editingCell={editingCell}
                                      setEditingCell={setEditingCell}
                                      formattedMembersOptions={
                                        formattedMembersOptions
                                      }
                                      getMultiSelectMemberValues={
                                        getMultiSelectMemberValues
                                      }
                                      handleUsersInRoleChange={
                                        handleUsersInRoleChange
                                      }
                                    />
                                    <TaskUserCell
                                      members={members}
                                      task={task}
                                      roleName="OBSERVER"
                                      roleId={3}
                                      isDisabled={
                                        isPendingApproval || !hasPermission
                                      }
                                      hasPermission={hasPermission}
                                      editingCell={editingCell}
                                      setEditingCell={setEditingCell}
                                      formattedMembersOptions={
                                        formattedMembersOptions
                                      }
                                      getMultiSelectMemberValues={
                                        getMultiSelectMemberValues
                                      }
                                      handleUsersInRoleChange={
                                        handleUsersInRoleChange
                                      }
                                    />

                                    <div
                                      className="task-col col-date"
                                      onClick={() => {
                                        setSelectedTaskId(task.id);
                                        setShowDetailModal(true);
                                      }}
                                    >
                                      {task.startDate
                                        ? formatDate(task.startDate)
                                        : "Chưa có"}
                                    </div>
                                    <div
                                      className={`task-col col-date ${
                                        isOverdue(task.deadline, task.status)
                                          ? "text-danger fw-bold"
                                          : ""
                                      }`}
                                      onClick={() => {
                                        setSelectedTaskId(task.id);
                                        setShowDetailModal(true);
                                      }}
                                      title={
                                        isOverdue(task.deadline, task.status)
                                          ? "Công việc này đã quá hạn"
                                          : ""
                                      }
                                    >
                                      {task.deadline
                                        ? formatDate(task.deadline)
                                        : "Chưa có"}
                                    </div>

                                    <div className="task-row col-note">
                                      <NoteCell note={task.note} />
                                    </div>
                                  </div>
                                )}
                              </Draggable>

                              {/* Input subtask */}
                              {addingSubtaskForId === task.id && (
                                <div
                                  className="task-row"
                                  style={{ borderBottom: "1px solid #ccc" }}
                                >
                                  <div
                                    className="task-col  col-drag"
                                    style={{ borderBottom: "none" }}
                                  ></div>
                                  <div
                                    className="task-col"
                                    style={{ borderBottom: "none" }}
                                    colSpan="11"
                                  ></div>
                                </div>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
              ) : (
                // Hiển thị thông báo khi không có task
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    color: "#777",
                  }}
                >
                  <p style={{ fontSize: "16px" }}>Không có công việc nào</p>
                </div>
              )}
            </div>

            <div
              ref={wrapperRef}
              style={{ textAlign: "left", marginBottom: "20px" }}
            >
              <button
                className="btn-add-task"
                onClick={openCreateMainTaskModal}
              >
                <span style={{ marginRight: "8px" }}></span>
                <FontAwesomeIcon icon={faPlus} />
                <span style={{ marginRight: "8px" }}></span> Thêm công việc
              </button>
            </div>
          </div>
        )}
      </div>
      {selectedTaskId && (
        <TaskDetail
          member={members}
          role={role}
          taskId={selectedTaskId}
          projectId={projectId}
          showModal={showDetailModal}
          onTaskUpdated={handleTaskUpdated}
          onSelectTask={handleSelectTask}
          onClose={() => setShowDetailModal(false)}
          // onUpdateTask={}
        />
      )}
      {showCreateTaskModal && (
        <ModalAddTask
          show={showCreateTaskModal}
          onClose={() => setShowCreateTaskModal(false)}
          projectId={projectId}
          parentId={currentParentTaskId}
          title={currentParentTitle}
          onTaskCreated={handleTaskCreated}
        />
      )}
    </>
  );
};

export default TaskList;
