import React, { useEffect, useState, useContext } from "react";
import {
  FaUser,
  FaKey,
  FaHome,
  FaVenusMars,
  FaIdCard,
  FaMapMarkerAlt,
  FaFileInvoiceDollar,
  FaUserShield,
  FaBirthdayCake,
  FaPhone,
  FaHospital,
  FaPencilAlt,
  FaSave,
  FaTimes,
  FaCheck,
  FaHistory,
  FaBuilding,
  FaBriefcase,
  FaSitemap,
} from "react-icons/fa";
import { IoMail } from "react-icons/io5";
import ModalProfileHistory from "./ModalProfileHistory";
import axios from "axios";
import imageDefault from "./../../../assets/user/avatar/imageDefault.jpg";
import "bootstrap/dist/css/bootstrap.min.css";
import "./../../../Styles/Profile/Profile.css";
import { AppContext } from "../../../Context/AppContext";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
// THÊM: Import icon faSync từ @fortawesome/free-solid-svg-icons
import { FaSyncAlt } from "react-icons/fa"; // Sử dụng FaSyncAlt từ react-icons/fa
// Giả sử bạn muốn dùng FontAwesomeIcon:
// import { faSync } from "@fortawesome/free-solid-svg-icons";

// --- Helper Components ---
const ProfileItem = ({ icon, label, ...props }) => (
  <div className="profile-info-item">
    <label className="profile-info-label">
      {icon} {label}
    </label>
    <input className="profile-info-value" {...props} />
  </div>
);

// --- Main Component ---
function ProfileInfo() {
  const { userId } = useParams();
  const {
    API_BACK,
    accessToken,
    userInfor,
    userInforFull,
    currentPermission,
    fetchUserInfo,
    fetchUnreadNotificationCount,
  } = useContext(AppContext);
  const [modalHistory, setModalHistory] = useState(false);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [isApproved, setIsApproved] = useState(false);

  const [organizationalRoles, setOrganizationalRoles] = useState({});
  const userIdToFetch = userId || userInfor?.userId;
  const statusMap = {
    VERIFIED: { text: "Đã xác minh", color: "#28a745" },
    PENDING: { text: "Chờ xác minh", color: "#fd7e14" },
    REJECTED: { text: "Bị từ chối", color: "#dc3545" },
    default: { text: "Chưa xác minh", color: "#6c757d" },
  };

  // --- Functions ---
  const formatDateForInput = (dateArray) => {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3)
      return dateArray;
    const [year, month, day] = dateArray;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`;
  };

  const handleApprove = async (status) => {
    let reason = "Thông tin hồ sơ hợp lệ, đã được xác minh.";
    if (status === "REJECTED") {
      const userReason = window.prompt("Vui lòng nhập lý do từ chối:", "");
      if (userReason === null) {
        return;
      }
      if (userReason.trim() === "") {
        toast.warn("Lý do từ chối không được để trống.");
        return;
      }
      reason = userReason.trim();
    } else {
      const confirmApprove = window.confirm(
        "Bạn có chắc muốn xác minh thông tin người dùng này?"
      );
      if (!confirmApprove) return;
    }

    setIsLoading(true);
    try {
      await axios.post(
        `${API_BACK}/api/approvals/process-verification`,
        {
          isApproved: status === "APPROVED",
          requestType: "VERIFY_USER_INFO",
          entityId: profile?.userInfo?.id,
          requesterId: userIdToFetch,
          reason: reason,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const successMessage =
        status === "APPROVED" ? "Xác minh thành công!" : "Từ chối thành công!";
      toast.success(successMessage);
      fetchUserProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    if (!userIdToFetch) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_BACK}/users/${userIdToFetch}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (response.data.success) {
        let fetchedData = response.data.data;
        if (fetchedData.gender === null) {
          fetchedData.gender = 0;
        }
        setOrganizationalRoles(fetchedData.organizationalRoles || {});
        setProfile(fetchedData);
        setEditData(fetchedData);
      }
    } catch (error) {
      toast.error("Không thể tải thông tin người dùng.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userIdToFetch === userInfor?.userId) {
      setIsEditing(false);
      setProfile(userInfor);
      setEditData(userInfor);
      setOrganizationalRoles(userInfor?.organizationalRoles || {});
    } else {
      fetchUserProfile();
    }
  }, [userIdToFetch, API_BACK, accessToken, userInfor]);

  // --- Event Handlers ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({
      ...prev,
      userInfo: { ...prev.userInfo, [name]: value },
    }));
  };

  const handleGenderChange = (newGender) => {
    if (!isEditing) return;
    setEditData((prev) => ({
      ...prev,
      userInfo: { ...prev.userInfo, gender: newGender },
    }));
  };

  const handleCancel = () => {
    setEditData(profile);
    setIsEditing(false);
  };

  const handleSave = async () => {
    const hasChanges =
      JSON.stringify(editData.userInfo) !== JSON.stringify(profile.userInfo);
    if (!hasChanges) {
      toast.info("Không có thay đổi nào để lưu.");
      setIsEditing(false);
      return;
    }

    const confirmSave = window.confirm("Bạn có chắc muốn lưu các thay đổi?");
    if (!confirmSave) return;
    if (editData.userInfo.gender === null) {
      setEditData((prev) => ({
        ...prev,
        userInfo: { ...prev.userInfo, gender: 0 },
      }));
    }
    setIsLoading(true);
    try {
      await axios.put(
        `${API_BACK}/users/${userIdToFetch}`,
        { ...editData.userInfo },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setProfile(editData);
      setIsEditing(false);
      if (currentPermission.USER?.canApprove) {
        toast.success("Cập nhật thông tin thành công!");
      } else {
        toast.success("Cập nhật thông tin thành công! chờ xác minh !");
      }
      if (userIdToFetch == userInfor?.userId) {
        fetchUserInfo();
      }
      fetchUnreadNotificationCount();
    } catch (error) {
      let errorMessage = "Cập nhật thất bại.";
      const responseData = error.response?.data;
      if (responseData) {
        errorMessage = responseData.message || errorMessage;
        const validationErrors = responseData.data;
        if (
          validationErrors &&
          typeof validationErrors === "object" &&
          Object.keys(validationErrors).length > 0
        ) {
          const firstError = Object.values(validationErrors)[0];
          errorMessage += `: ${firstError}`;
        }
      }
      toast.error(errorMessage || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  if (!profile || !editData.userInfo || isLoading || !currentPermission) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div className="spinner-container">
          <div className="spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  if (!currentPermission.USER?.canView && userIdToFetch !== userInfor?.userId) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <h2>Bạn không có quyền truy cập vào chức năng này.</h2>
      </div>
    );
  }

  const { username, email, roles, userInfo } = editData;
  const {
    firstName,
    lastName,
    address,
    phone,
    dateOfBirth,
    identification,
    gender,
    taxId,
    insuranceId,
    verificationStatus,
  } = userInfo;
  const roleNames =
    roles?.map((r) => r.roleName).join(", ") || "Chưa có vai trò";
  let statusInfo = statusMap[verificationStatus] || statusMap.default;

  return (
    <div className="base-container">
      <div className="profile-header" style={{ marginTop: "30px" }}>
        <img
          src={editData.avatarUrl || imageDefault}
          alt="Avatar"
          className="profile-avatar"
        />
        <div className="profile-header-info">
          <h2>{`${firstName || ""} ${lastName || ""}`}</h2>
          <p>{roleNames || "Không có vai"}</p>
          <p style={{ color: statusInfo.color, fontWeight: "bold" }}>
            {statusInfo.text}
          </p>
        </div>
        <div className="profile-actions">
          {isEditing ? (
            <>
              <button className="btn btn-danger" onClick={handleCancel}>
                <FaTimes /> Hủy
              </button>
              <button className="btn btn-primary" onClick={handleSave}>
                <FaSave /> Lưu
              </button>
            </>
          ) : (
            <>
              {/* THÊM NÚT TẢI LẠI Ở ĐÂY */}
              <button
                className="btn btn-secondary"
                onClick={fetchUserProfile}
                title="Tải lại thông tin"
              >
                <FaSyncAlt />
              </button>

              {currentPermission.USER?.canApprove &&
                verificationStatus === "PENDING" && (
                  <button
                    className="btn btn-success"
                    onClick={() => handleApprove("APPROVED")}
                  >
                    <FaCheck /> Phê duyệt
                  </button>
                )}
              {currentPermission.USER?.canApprove &&
                verificationStatus === "PENDING" && (
                  <button
                    className="btn btn-danger"
                    onClick={() => handleApprove("REJECTED")}
                  >
                    <FaTimes /> Từ chối
                  </button>
                )}
              {currentPermission.AUDIT_LOG?.canView && (
                <button
                  className="btn btn-secondary"
                  onClick={() => setModalHistory(true)}
                >
                  <FaHistory /> Lịch sử
                </button>
              )}
              {(currentPermission.USER?.canUpdate ||
                userIdToFetch === userInfor?.userId) && (
                <button
                  className="btn btn-primary"
                  onClick={() => setIsEditing(true)}
                >
                  <FaPencilAlt /> Chỉnh sửa
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {/* Organizational Roles Section */}
      <div
        className="profile-info-item full-width-item"
        style={{ marginBottom: "20px" }}
      >
        <label className="profile-info-label">
          <FaSitemap /> Vai trò Tổ chức
        </label>
        <div className="organizational-roles-container">
          {organizationalRoles?.department && (
            <div className="org-role-item">
              <FaBuilding className="org-role-icon" />
              <strong>Bộ phận:</strong> {organizationalRoles.department.name}
              {organizationalRoles.department.isHead && (
                <span className="org-role-tag">Giám đốc bộ phận</span>
              )}
            </div>
          )}
          {organizationalRoles?.companies?.length > 0 && (
            <div className="org-role-item">
              <FaBriefcase className="org-role-icon" />
              <strong>Công ty:</strong>
              {organizationalRoles.companies.map((company, index) => (
                <React.Fragment key={company.id || company.name || index}>
                  <span className="org-role-value">
                    {company.name}
                    {company.isDirector && (
                      <span className="org-role-tag">Giám đốc</span>
                    )}
                  </span>
                  {index < organizationalRoles?.companies?.length - 1 && ", "}
                </React.Fragment>
              ))}
            </div>
          )}
          {organizationalRoles?.projectManagementRoles?.length > 0 && (
            <div className="org-role-item">
              <FaBuilding className="org-role-icon" />
              <strong>Dự án:</strong>
              {organizationalRoles.projectManagementRoles.map(
                (project, index) => (
                  <React.Fragment key={project.id || project.name || index}>
                    <span className="org-role-value">
                      {project.name}
                      <span className="org-role-tag">{project.roleName}</span>
                    </span>
                    {index <
                      organizationalRoles?.projectManagementRoles?.length - 1 &&
                      ", "}
                  </React.Fragment>
                )
              )}
            </div>
          )}
        </div>
      </div>
      <div className="profile-info-grid">
        <ProfileItem
          icon={<FaKey />}
          label="Tên đăng nhập"
          value={username}
          readOnly
        />
        <ProfileItem
          icon={<FaUser />}
          label="Họ và tên đệm"
          name="firstName"
          value={firstName}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaUser />}
          label="Tên"
          name="lastName"
          value={lastName}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem icon={<IoMail />} label="Email" value={email} readOnly />
        <ProfileItem
          icon={<FaPhone />}
          label="Số điện thoại"
          name="phone"
          value={phone}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaBirthdayCake />}
          label="Ngày sinh"
          name="dateOfBirth"
          type="date"
          value={formatDateForInput(dateOfBirth)}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaHome />}
          label="Địa chỉ"
          name="address"
          value={address}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaFileInvoiceDollar />}
          label="Mã số thuế"
          name="taxId"
          value={taxId}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <div className="profile-info-item">
          <label className="profile-info-label">
            <FaVenusMars /> Giới tính
          </label>
          <div className="gender-group">
            <div
              style={{ borderRight: "1px solid #ccc" }}
              className={`gender-option ${gender === true ? "active" : ""}`}
              onClick={() => handleGenderChange(true)}
            >
              Nam
            </div>
            <div
              className={`gender-option ${gender === false ? "active" : ""}`}
              onClick={() => handleGenderChange(false)}
            >
              Nữ
            </div>
          </div>
        </div>
        <ProfileItem
          icon={<FaIdCard />}
          label="CCCD"
          name="identification"
          value={identification}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaIdCard />}
          label="Ngày cấp CCCD"
          name="identificationIssueDate"
          type="date"
          value={formatDateForInput(userInfo.identificationIssueDate)}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaIdCard />}
          label="Ngày hết hạn CCCD"
          name="identificationExpiryDate"
          type="date"
          value={formatDateForInput(userInfo.identificationExpiryDate)}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaMapMarkerAlt />}
          label="Nơi cấp CCCD"
          name="identificationIssuePlace"
          value={userInfo.identificationIssuePlace}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaHospital />}
          label="Số BHYT"
          name="insuranceId"
          value={insuranceId}
          readOnly={!isEditing}
          onChange={handleInputChange}
        />
        <ProfileItem
          icon={<FaUserShield />}
          label="Vai trò"
          value={roleNames}
          readOnly
        />
      </div>
      {modalHistory && (
        <ModalProfileHistory
          userId={userIdToFetch}
          show={modalHistory}
          onClose={() => setModalHistory(false)}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}
    </div>
  );
}

export default ProfileInfo;
