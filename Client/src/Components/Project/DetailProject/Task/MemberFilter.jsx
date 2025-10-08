// src/components/MemberFilter.js

import React from "react";

const MemberFilter = ({ members, onFilterChange, selectedMemberIds }) => {
  // --- NEW ---
  // Điều kiện mới: Nút "All" được chọn khi số ID trong bộ lọc bằng tổng số thành viên
  const areAllSelected =
    members.length > 0 && selectedMemberIds.length === members.length;

  return (
    <div className="member-filter-container">
      <div className="avatar-list">
        <div
          // --- CHANGED ---
          // Thay đổi điều kiện className ở đây
          className={`avatar-item all-users ${
            areAllSelected ? "selected" : ""
          }`}
          onClick={() => onFilterChange(null)}
          title="Chọn / Bỏ chọn tất cả"
        >
          <span>All</span>
        </div>

        {members.map((member) => (
          <div
            key={member.userId}
            className={`avatar-item ${
              selectedMemberIds.includes(member.userId) ? "selected" : ""
            }`}
            onClick={() => onFilterChange(member.userId)}
            title={member.userName}
          >
            {member.avatarUrl ? (
              <img src={member.avatarUrl} alt={member.userName} />
            ) : (
              <span className="initials">
                {/* getInitials(member.userName) */}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MemberFilter;
