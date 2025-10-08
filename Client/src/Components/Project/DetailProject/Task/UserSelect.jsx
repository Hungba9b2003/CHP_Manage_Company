import React from "react";
import Select from "react-select";
import Image from "react-bootstrap/Image"; // Assuming you use react-bootstrap Image
import { max } from "moment";

// This will be passed to react-select's `formatOptionLabel` prop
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

// Custom styles for react-select when used for user selection
const userSelectStyles = {
  control: (provided, state) => ({
    // <-- Thêm 'state' ở đây
    ...provided,
    minHeight: "38px",
    minWidth: "240px",
    maxWidth: "240px",
    borderRadius: "4px",
    cursor: state.isDisabled ? "not-allowed" : "pointer", // <-- Thay đổi con trỏ
    display: "flex",
    alignItems: "center",
    // === CẬP NHẬT MÀU NỀN KHI DISABLED ===
    backgroundColor: state.isDisabled ? "#E9ECEF" : provided.backgroundColor,
  }),
  singleValue: (provided, state) => ({
    // <-- Thêm 'state' và cập nhật màu chữ
    ...provided,
    display: "flex",
    alignItems: "center",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "calc(100% - 8px)",
    // Cập nhật màu chữ khi disabled để dễ đọc hơn
    color: state.isDisabled ? "#6c757d" : provided.color,
  }),
  multiValue: (provided) => ({
    ...provided,
    backgroundColor: "#e0e0e0",
    borderRadius: "4px",
    margin: "2px",
    display: "flex",
  }),
  multiValueLabel: (provided) => ({
    ...provided,
    color: "#333",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "160px",
  }),
  multiValueRemove: (provided) => ({
    ...provided,
    color: "#999",
    "&:hover": {
      backgroundColor: "#f0f0f0",
      color: "#666",
    },
  }),
  option: (provided) => ({
    ...provided,
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "#f0f0f0",
    },
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  }),
  menu: (provided) => ({
    ...provided,
    zIndex: 99999,
  }),
  menuPortal: (base) => ({
    ...base,
    paddingTop: 0,
    paddingBottom: 0,
    zIndex: 9999,
  }),
};

const UserSelect = ({
  value,
  options,
  onChange,
  placeholder = "Chọn người dùng...",
  isDisabled,
  isMulti, // Thêm prop isMulti vào đây
}) => {
  return (
    <Select
      menuPlacement="auto"
      menuPosition="fixed"
      classNamePrefix="user-select" // Custom prefix for CSS
      options={options}
      value={value} // The selected { value, label, avatarUrl } object(s)
      onChange={onChange}
      formatOptionLabel={formatUserOptionLabel} // Use our custom formatter
      styles={userSelectStyles} // Apply our user-specific styles
      menuPortalTarget={document.body} // Crucial for rendering above modal
      placeholder={placeholder}
      isDisabled={isDisabled} // Disable if needed
      isMulti={isMulti} // Truyền prop isMulti vào Select component
    />
  );
};

export default UserSelect;
