// src/components/TaskUserCell.js

import React, { useRef, useEffect, useMemo } from "react";
import { Image } from "react-bootstrap";
import UserSelect from "./UserSelect";
import { toast } from "react-toastify";

// Hàm helper để lấy danh sách người dùng theo vai trò
const getUsersByRole = (users, roleName) => {
  if (!users || !Array.isArray(users)) return [];
  return users.filter((user) => user.roleName === roleName);
};

const TaskUserCell = ({
  task,
  members,
  roleName,
  hasPermission,
  editingCell,
  setEditingCell,
  formattedMembersOptions,
  getMultiSelectMemberValues,
  handleUsersInRoleChange,
  roleId,
  isDisabled,
}) => {
  const cellRef = useRef(null);
  const usersInRole = getUsersByRole(task.relatedUsers, roleName);
  const currentMemberIds = useMemo(() => {
    if (!Array.isArray(members)) return new Set();
    return new Set(members.map((member) => member.userId));
  }, [members]);

  const visibleUsers = useMemo(() => {
    return usersInRole.filter((user) => currentMemberIds.has(user.userId));
  }, [usersInRole, currentMemberIds]);
  const MAX_AVATARS_TO_SHOW = 8;
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cellRef.current && !cellRef.current.contains(event.target)) {
        if (editingCell?.taskId === task.id && editingCell?.role === roleName) {
          setEditingCell(null);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [editingCell, task.id, roleName, setEditingCell]);

  const isEditingThisCell =
    hasPermission &&
    editingCell?.taskId === task.id &&
    editingCell?.role === roleName;

  // Tính toán số lượng người dùng còn lại
  const remainingUserCount = visibleUsers.length - MAX_AVATARS_TO_SHOW;

  return (
    <div
      style={{ cursor: hasPermission ? "pointer" : "default" }}
      className="task-col col-user"
      onClick={() => {
        if (hasPermission && !isEditingThisCell) {
          // Thêm điều kiện !isEditingThisCell để tránh gọi lại khi đang mở
          setEditingCell({ taskId: task.id, role: roleName });
        }
      }}
      ref={cellRef}
    >
      {isEditingThisCell ? (
        // --- CHẾ ĐỘ SỬA ---
        <UserSelect
          isMulti
          isDisabled={isDisabled}
          options={formattedMembersOptions}
          value={getMultiSelectMemberValues(visibleUsers.map((u) => u.userId))}
          onChange={(selectedOptions) =>
            handleUsersInRoleChange(task.id, roleName, roleId, selectedOptions)
          }
          placeholder="Chọn..."
          autoFocus
          menuIsOpen
        />
      ) : (
        // --- CHẾ ĐỘ XEM (ĐÃ CẬP NHẬT) ---
        <div
          className="avatar-stack"
          style={!hasPermission ? { opacity: 0.7 } : {}}
        >
          {visibleUsers.length > 0 ? (
            <>
              {/* Chỉ render tối đa MAX_AVATARS_TO_SHOW */}
              {visibleUsers.slice(0, MAX_AVATARS_TO_SHOW).map((user) => (
                <Image
                  key={user.userId}
                  src={user.avatarUrl || "/default-avatar.png"}
                  roundedCircle
                  width={24}
                  height={24}
                  title={user.userName || user.fullName}
                  className="avatar-item"
                />
              ))}
              {/* Hiển thị số lượng còn lại nếu có */}
              {remainingUserCount > 0 && (
                <div
                  className="avatar-item avatar-more-indicator"
                  title={`${remainingUserCount} người khác`}
                >
                  +{remainingUserCount}
                </div>
              )}
            </>
          ) : (
            <span className="no-assignee">Chưa có</span>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskUserCell;
