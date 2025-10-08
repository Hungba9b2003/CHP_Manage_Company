// src/hooks/usePermissions.js
import { useContext } from "react";
import { AppContext } from "../../../../Context/AppContext"; // Cập nhật đúng đường dẫn

/**
 * Custom Hook để kiểm tra quyền của người dùng hiện tại đối với một công việc cụ thể.
 * @param {object} task - Object công việc cần kiểm tra quyền.
 * @returns {object} - Một object chứa các cờ boolean về quyền hạn.
 * - canEditAll: Có thể sửa tất cả thông tin (assigner, reporter).
 * - canChangeStatus: Có thể thay đổi trạng thái (assignee, assigner, reporter).
 * - canDelete: Có thể xóa công việc.
 * - canChangeAssignee: Có thể thay đổi người phụ trách.
 */
export const usePermissions = (task) => {
  const { userInfor } = useContext(AppContext);
  if (!userInfor || !task || !task.relatedUsers) {
    // Trả về trạng thái không có quyền nếu thiếu thông tin
    return {
      canEditAll: false,
      canChangeStatus: false,
      canDelete: false,
      canChangeAssignee: false,
    };
  }

  const currentUserId = userInfor.id;

  // Kiểm tra vai trò của người dùng hiện tại trong công việc này
  const isAssignee = task.relatedUsers.some(
    (u) => u.roleName === "ASSIGNEE" && u.userId === currentUserId
  );

  const isAssigner = task.relatedUsers.some(
    (u) => u.roleName === "ASSIGNER" && u.userId === currentUserId
  );

  // Bạn có thể thêm vai trò 'reporter' nếu cần
  // const isReporter = task.relatedUsers.some(u => u.roleName === 'REPORTER' && u.userId === currentUserId);

  // Định nghĩa các quyền dựa trên vai trò
  // Người giao (assigner) có toàn quyền
  const canEditAll = isAssigner; // hoặc isAssigner || isReporter

  // Người được giao (assignee) chỉ có quyền cập nhật trạng thái
  // Người có toàn quyền cũng có thể cập nhật trạng thái
  const canChangeStatus = canEditAll || isAssignee;

  // Chỉ người có toàn quyền mới được xóa hoặc thay đổi người phụ trách
  const canDelete = canEditAll;
  const canChangeAssignee = canEditAll;

  return {
    canEditAll,
    canChangeStatus,
    canDelete,
    canChangeAssignee,
  };
};
