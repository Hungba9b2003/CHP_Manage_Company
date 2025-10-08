import React, { useState, useEffect } from "react";
import "./../../Styles/UserSearch.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";

export default function RoleSelectorPopup({
  user,
  onClose,
  onSave,
  availableRoles,
  currentRole,
}) {
  // selectedRole will store the integer value of the role
  const [selectedRole, setSelectedRole] = useState(currentRole);

  useEffect(() => {
    // Ensure that currentRole (integer) updates the state
    setSelectedRole(currentRole);
  }, [currentRole]);

  // handleSelectRole now takes the role object {value, label} but stores its 'value'
  const handleSelectRole = (roleOption) => {
    setSelectedRole(roleOption.value);
  };

  const handleConfirm = () => {
    onSave(selectedRole); // selectedRole is already the integer value
  };

  return (
    <div className="user-search-modal-overlay">
      <div className="user-search-modal-box">
        <button className="user-search-modal-box-close" onClick={onClose}>
          <FontAwesomeIcon icon={faTimes} />
        </button>
        <h2 className="user-search-modal-box-title">Gán vai trò</h2>

        <div className="user-search-list-container">
          {/* Iterate over availableRoles, which are now objects {value, label} */}
          {availableRoles.map((roleOption) => (
            <div
              // Use roleOption.value for the key
              key={roleOption.value}
              className={`user-search-card group ${
                selectedRole === roleOption.value ? "selected-user" : ""
              }`}
              onClick={() => handleSelectRole(roleOption)} // Pass the whole object to handleSelectRole
            >
              <div className="user-search-info">
                {/* Display the label property of the role object */}
                <div className="user-search-name">{roleOption.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="user-search-modal-actions">
          <div
            className="user-search-modal-actions"
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              marginTop: "16px",
            }}
          >
            <button onClick={onClose} className="btn btn-danger">
              Hủy
            </button>
            <button onClick={handleConfirm} className="btn btn-primary">
              Xác nhận
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
