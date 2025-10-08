// src/components/AdvancedFilterPanel.js

import React from "react";
import Select from "react-select";
import DatePicker, { registerLocale } from "react-datepicker";
import MemberFilter from "./MemberFilter"; // Sử dụng lại MemberFilter
import { vi } from "date-fns/locale/vi";
import "./../../../../../node_modules/react-datepicker/dist/react-datepicker.css";
registerLocale("vi", vi);
const AdvancedFilterPanel = ({
  members,
  filterParams,
  onFilterChange,
  statusOptions,
  taskRoleOptions,
}) => {
  const selectStyles = {
    container: (provided) => ({ ...provided, margin: "0 8px", width: "200px" }),
    menu: (provided) => ({ ...provided, zIndex: 1050 }),
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  return (
    <>
      <div>
        <Select
          isMulti
          menuPlacement="auto"
          menuPosition="fixed"
          options={taskRoleOptions}
          placeholder="Vai trò..."
          styles={selectStyles}
          value={taskRoleOptions.filter((opt) =>
            filterParams.taskRoleCodes.includes(opt.value)
          )}
          onChange={(options) =>
            onFilterChange(
              "taskRoleCodes",
              options ? options.map((o) => o.value) : []
            )
          }
        />
      </div>
      <div>
        <Select
          isMulti
          menuPlacement="auto"
          menuPosition="fixed"
          options={statusOptions}
          placeholder="Trạng thái..."
          styles={selectStyles}
          value={statusOptions.filter((opt) =>
            filterParams.statuses.includes(opt.value)
          )}
          onChange={(options) =>
            onFilterChange(
              "statuses",
              options ? options.map((o) => o.value) : []
            )
          }
        />
      </div>
      <div
        className="date-filter-container datepicker-wrapper"
        style={{ margin: "0 8px", display: "flex", alignItems: "center" }}
      >
        <div style={{ position: "relative" }}>
          <DatePicker
            locale="vi"
            dateFormat="dd/MM/yyyy"
            popperClassName="datepicker-on-top"
            selected={filterParams.deadlineFrom}
            onChange={(date) => onFilterChange("deadlineFrom", date)}
            placeholderText="Ngày kết thúc từ"
            className="form-control"
            isClearable
            usePortal
            portalId="datepicker-portal"
          />
        </div>
        <span style={{ margin: "0 5px" }}>-</span>
        <DatePicker
          locale="vi"
          dateFormat="dd/MM/yyyy"
          popperClassName="datepicker-on-top"
          selected={filterParams.deadlineTo}
          onChange={(date) => onFilterChange("deadlineTo", date)}
          minDate={filterParams.deadlineFrom}
          placeholderText="Ngày kết thúc đến"
          className="form-control"
          isClearable
          usePortal
          portalId="datepicker-portal"
        />
      </div>
      <div>
        <MemberFilter
          members={members}
          selectedMemberIds={filterParams.involvedUserIds}
          onFilterChange={(userId) => {
            const currentIds = filterParams.involvedUserIds;
            const allMemberIds = members.map((m) => m.userId);
            let newIds;

            if (userId === null) {
              // Khi người dùng nhấn nút "All"
              // Nếu tất cả thành viên đã được chọn, thì bỏ chọn tất cả
              if (currentIds.length === allMemberIds.length) {
                newIds = [];
              } else {
                // Ngược lại, chọn tất cả
                newIds = allMemberIds;
              }
            } else {
              // Khi nhấn vào một thành viên cụ thể
              newIds = currentIds.includes(userId)
                ? currentIds.filter((id) => id !== userId)
                : [...currentIds, userId];
            }
            onFilterChange("involvedUserIds", newIds);
          }}
        />
      </div>
    </>
  );
};

export default AdvancedFilterPanel;
