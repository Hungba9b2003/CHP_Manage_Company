import React, { useEffect, useState, useRef, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBan,
  faSave,
  faEdit,
  faPaperPlane,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import { toast } from "react-toastify";
import { useContext } from "react";
import { AppContext } from "../../../Context/AppContext";
import ModalAddTag from "../../Category/Tag/ModalAddTag";

const SuggestionBox = ({ suggestions, onSuggestionClick }) => {
  if (!suggestions || suggestions.length === 0) return null;
  return (
    <>
      <label className="suggestion-label">Gợi ý:</label>
      <ul className="suggestion-list">
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.id || index}
            onClick={() => onSuggestionClick(suggestion)}
          >
            {suggestion?.name}
          </li>
        ))}
      </ul>
    </>
  );
};

export default function CertificateDetail({
  onClose,
  onSave,
  id,
  show,
  uid,
  API_BACK,
  userInfor,
  accessToken,
  OpenModalSelectedSkill,
  setSkillIsHave,
  selectedSkills,
  setSelectedSkills,
  setCancel,
  currentPermission,
}) {
  const [fileMode, setFileMode] = useState("link");
  const [certificateDetail, setCertificateDetail] = useState(null);
  const [editedCertificate, setEditedCertificate] = useState(null);
  const [currentSkills, setCurrentSkills] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [file, setFile] = useState(null);
  const [selectedSkillList, setSelectedSkillList] = useState([]);
  const [tags, setTags] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const scrollContainerRef = useRef(null);
  const suggestionWrapperRef = useRef(null);
  const [certificateStandards, setCertificateStandards] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [activeSuggestionBox, setActiveSuggestionBox] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddTagModal, setShowAddTagModal] = useState(false);
  const [newTagNameTemp, setNewTagNameTemp] = useState("");
  const [suggestions, setSuggestions] = useState({
    name: [],
    certificateType: [],
    institution: [],
  });
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState({
    name: "",
    certificateType: "",
    institution: "",
  });
  const debounceTimerRef = useRef({});

  const toDateInputValue = (arr) => {
    // If `arr` is null, undefined, or not an array, return an empty string.
    if (!Array.isArray(arr) || arr.length < 3) {
      return "";
    }
    const [y, m, d] = arr;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };
  const certificateTypeOptions = [
    { value: "BACHELORS", label: "Bằng Cử nhân" },
    { value: "ENGINEER", label: "Bằng kĩ sư" },
    { value: "MASTERS", label: "Bằng Thạc sĩ" },
    { value: "PHD", label: "Bằng Tiến sĩ" },
    { value: "OTHER", label: "Khác" },
  ];
  const rankSuggestionsList = [
    "Xuất sắc",
    "Giỏi",
    "Khá",
    "Trung bình",
    "Đạt",
    "Không có",
  ];
  const majorSuggestionsList = [
    "Công nghệ phần mềm",
    "Hệ thống thông tin",
    "Khoa học máy tính",
    "An toàn thông tin",
    "Trí tuệ nhân tạo",
    "Quản trị kinh doanh",
    "Tài chính - Ngân hàng",
    "Marketing",
    "Kiến trúc hệ thống Cloud",
    "Quản lý dự án",
    "Kế toán - Kiểm toán",
    "Ngôn ngữ",
    "Không có",
  ];
  const formatDateArray = (arr) => {
    if (!Array.isArray(arr)) return arr;
    const [year, month, day] = arr;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
      2,
      "0"
    )}`;
  };
  const formatDate = (arr) => {
    const [year, month, day] = arr;
    return `${String(day).padStart(2, "0")}/${String(month).padStart(
      2,
      "0"
    )}/${year}`;
  };

  const handleApprove = async (status) => {
    let reason = "Thông tin hợp lệ, đã được xác minh.";
    if (status === "REJECTED") {
      const userReason = window.prompt("Vui lòng nhập lý do từ chối:", "");
      if (userReason === null) return;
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
          isApproved: status === "VERIFIED",
          requestType: "VERIFY_CERTIFICATE",
          entityId: id,
          requesterId: Number(uid),
          reason: reason,
        },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const successMessage =
        status === "VERIFIED" ? "Xác minh thành công!" : "Từ chối thành công!";
      toast.success(successMessage);
      onSave();
    } catch (error) {
      toast.error(error.response?.data?.message || "Lỗi hệ thống");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        suggestionWrapperRef.current &&
        !suggestionWrapperRef.current.contains(event.target)
      ) {
        setActiveSuggestionBox(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [suggestionWrapperRef]);

  const fetchCertificateDetail = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/users/${uid}/certificates/${id}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const detail = response.data.data;
      setCertificateDetail(detail);
      const formattedTags =
        detail.tags?.map((tag) => ({
          value: tag.id,
          label: tag?.name,
        })) || [];
      setEditedCertificate({
        ...detail,
        tags: formattedTags,
      });
      setSelectedSkillList(detail.validatedUserSkills || []);
      setCurrentSkills(detail.validatedUserSkills || []);
    } catch (error) {
      console.error("Error fetching certificate detail:", error);
      toast.error("Không thể tải chi tiết chứng chỉ.");
    }
  };

  const fetchTagDropdown = async () => {
    try {
      const response = await axios.get(`${API_BACK}/certificate-tags/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setTags(response.data.data || []);
    } catch (error) {
      console.error("Error fetching tag dropdown:", error);
    }
  };

  const fetchSuggestionData = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/certificate-standards/all`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (response.data.success) {
        setCertificateStandards(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching suggestion data:", error);
    }
  };

  useEffect(() => {
    if (selectedSkills.length === 0) {
      setSelectedSkillList(currentSkills);
      return;
    }
    const merged = selectedSkills.map((skill) => ({
      id: skill.id,
      skillId: skill.skillId,
      skillName: skill?.name,
      description: skill.description,
    }));
    setSelectedSkillList(merged);
  }, [selectedSkills, currentSkills]);

  useEffect(() => {
    if (show && id) {
      fetchCertificateDetail();
      fetchTagDropdown();
      fetchSuggestionData();
    } else if (!show) {
      setCertificateDetail(null);
      setEditedCertificate(null);
      setIsEditing(false);
    }
  }, [show, id, accessToken, API_BACK]);

  const handleInputChange = (e) => {
    const { name: fieldName, value } = e.target;
    setEditedCertificate((prev) => ({ ...prev, [fieldName]: value }));
    setDebouncedSearchTerm((prev) => ({ ...prev, [fieldName]: value }));
    setActiveSuggestionBox(fieldName);
  };

  useEffect(() => {
    ["name", "certificateType", "institution"].forEach((fieldName) => {
      if (debounceTimerRef.current[fieldName]) {
        clearTimeout(debounceTimerRef.current[fieldName]);
      }
      if (debouncedSearchTerm[fieldName].length > 1) {
        debounceTimerRef.current[fieldName] = setTimeout(() => {
          const baseSuggestionList = getSuggestionsForField(
            fieldName,
            editedCertificate
          );
          const filteredList = baseSuggestionList.filter((item) =>
            item
              .toLowerCase()
              .includes(debouncedSearchTerm[fieldName].toLowerCase())
          );
          setSuggestions((prev) => ({
            ...prev,
            [fieldName]: filteredList.map((item) => ({ name: item, id: item })),
          }));
        }, 500);
      } else {
        setSuggestions((prev) => ({ ...prev, [fieldName]: [] }));
      }
    });
  }, [debouncedSearchTerm, editedCertificate, certificateStandards]);

  const handleSuggestionClick = (fieldName, suggestionObject) => {
    setEditedCertificate((prev) => {
      // Đảm bảo prev không phải là null
      const newCert = { ...prev };
      newCert[fieldName] = suggestionObject.name;

      if (fieldName === "name") {
        const matchedStandard = certificateStandards.find(
          (s) => s.name === suggestionObject.name
        );
        if (matchedStandard) {
          newCert.certificateType = matchedStandard.type;
          newCert.institution = matchedStandard.issuingOrganization;
        }
      }
      return newCert;
    });

    setSuggestions((prev) => ({ ...prev, [fieldName]: [] }));
    setActiveSuggestionBox(null);
  };

  const getSuggestionsForField = useCallback(
    (fieldName, formState) => {
      let list = [];
      // Kiểm tra an toàn cho certificateStandards
      if (!certificateStandards) return [];

      if (fieldName === "name") {
        list = [...new Set(certificateStandards.map((s) => s.name))];
      } else if (fieldName === "certificateType") {
        // Kiểm tra an toàn cho formState
        if (!formState || !formState.name) return [];
        const types = certificateStandards
          .filter((s) => s.name === formState.name)
          .map((s) => s.type);
        list = [...new Set(types)];
      } else if (fieldName === "institution") {
        // Kiểm tra an toàn cho formState
        if (!formState || !formState.name || !formState.certificateType)
          return [];
        const orgs = certificateStandards
          .filter(
            (s) =>
              s.name === formState.name && s.type === formState.certificateType
          )
          .map((s) => s.issuingOrganization)
          .filter(Boolean);
        list = [...new Set(orgs)];
      } else if (fieldName === "major") {
        list = majorSuggestionsList;
      } else if (fieldName === "rank") {
        list = rankSuggestionsList;
      }
      return list;
    },
    [certificateStandards]
  );

  const handleSave = async () => {
    if (
      new Date(editedCertificate.expiryDate) <
      new Date(editedCertificate.issueDate)
    ) {
      toast.error("Ngày hết hạn không được trước ngày cấp.");
      return;
    }
    const confirmSave = window.confirm("Bạn có chắc muốn lưu các thay đổi?");

    if (!confirmSave) return;

    try {
      const formData = new FormData();
      let dataJson = {
        userId: uid,
        certificateType: editedCertificate.certificateType || "",
        name: editedCertificate.name || "",
        institution: editedCertificate.institution || "",
        major: editedCertificate.major || "",
        rank: editedCertificate.rank || "",
        issueDate:
          typeof editedCertificate.issueDate === "string"
            ? editedCertificate.issueDate
            : formatDateArray(editedCertificate.issueDate),
        expiryDate:
          typeof editedCertificate.expiryDate === "string"
            ? editedCertificate.expiryDate
            : formatDateArray(editedCertificate.expiryDate),
        tagNames: editedCertificate?.tags?.map((tag) => tag.label) || [],
        validatedUserSkillIds:
          selectedSkillList?.map((skill) => skill.id) || [],
      };
      if (fileMode === "upload" && file) {
        formData.append("file", file);
      } else if (fileMode === "link" && editedCertificate.fileUrl) {
        dataJson.fileUrl = editedCertificate.fileUrl;
      }
      formData.append("data", JSON.stringify(dataJson));

      const response = await axios.put(
        `${API_BACK}/users/${uid}/certificates/${id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
      setIsEditing(false);
      fetchCertificateDetail();
      onSave();
      if (
        !currentPermission?.CERTIFICATE?.canUpdate &&
        currentPermission?.CERTIFICATE?.canSendRequest
      ) {
        toast.info("Đã gửi yêu cầu cập nhật chứng chỉ.");
      } else {
        toast.success("Cập nhật chứng chỉ thành công.");
      }
    } catch (error) {
      console.error("Lỗi khi lưu chứng chỉ:", error);
      let errorMessage = "";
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
    }
  };

  const handleFocus = (fieldName) => {
    const fullSuggestionList = getSuggestionsForField(
      fieldName,
      editedCertificate
    );
    setSuggestions((prev) => ({
      ...prev,
      [fieldName]: fullSuggestionList.map((item) => ({ name: item, id: item })),
    }));
    setActiveSuggestionBox(fieldName);
  };

  const handleCancelEdit = () => {
    setEditedCertificate(certificateDetail);
    setIsEditing(false);
    setSelectedSkills([]);
    setCancel(true);
  };

  const handleCreateTag = (inputValue) => {
    setNewTagNameTemp(inputValue);
    setShowAddTagModal(true);
  };

  const handleNewTagCreated = (newTag) => {
    fetchTagDropdown().then(() => {
      const newOption = {
        value: newTag?.id,
        label: newTag?.name,
      };
      setEditedCertificate((prev) => {
        const existingTags = prev.tags || [];
        const newTags = [...existingTags, newOption];
        return {
          ...prev,
          tags: newTags,
        };
      });
    });
    setShowAddTagModal(false);
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
      if (isMenuOpen) {
        setIsMenuOpen(false);
      }
    };
    container.addEventListener("scroll", handleScroll);
    return () => {
      container.removeEventListener("scroll", handleScroll);
    };
  }, [isMenuOpen]);

  if (!show) return null;
  if (!certificateDetail || !currentPermission || isLoading) {
    return (
      <div className="modal-overlay">
        <div
          className="modal-content"
          style={{ maxWidth: "600px", width: "90%" }}
        >
          <div className="spinner-container">
            <button
              className="modal-close-btn"
              onClick={() => {
                handleCancelEdit();
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
            <div className="spinner"></div>
            <p>Đang tải chi tiết chứng chỉ...</p>
          </div>
        </div>
      </div>
    );
  }

  const cert = isEditing ? editedCertificate : certificateDetail;
  const tagOptions = tags.map((tag) => ({
    value: tag?.id,
    label: tag?.name,
    description: tag.description,
  }));

  return (
    <>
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
              <h2
                style={{
                  justifyContent: "center",
                  borderBottom: "1px solid var(--border-color)",
                }}
              >
                Chi tiết chứng chỉ: {certificateDetail?.name}
              </h2>
            </div>
            <button
              className="modal-close-btn"
              onClick={() => {
                handleCancelEdit();
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div
            ref={scrollContainerRef}
            style={{ display: "flex" }}
            className="modal-body"
          >
            {/* Left column */}
            <div style={{ flex: 1, marginRight: "20px" }}>
              {[
                { label: "Tên chứng chỉ", key: "name" },
                { label: "Loại chứng chỉ", key: "certificateType" },
                { label: "Tổ chức cấp", key: "institution" },
                { label: "Chuyên ngành", key: "major" },
                { label: "Xếp loại (Rank)", key: "rank" },
              ].map(({ label, key }) => (
                <div
                  className={isEditing ? "form-group" : "detail-group"}
                  key={key}
                  ref={
                    key === activeSuggestionBox ? suggestionWrapperRef : null
                  }
                >
                  <label>{label}:</label>
                  {isEditing ? (
                    <>
                      {key === "certificateType" ? (
                        <select
                          name={key}
                          value={cert[key] || ""}
                          onChange={handleInputChange}
                          onFocus={() => handleFocus(key)}
                          className="form-control"
                        >
                          <option value="" disabled>
                            -- Chọn loại chứng chỉ --
                          </option>
                          {certificateTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <>
                          <textarea
                            name={key}
                            value={cert[key] || ""}
                            onChange={handleInputChange}
                            onFocus={() => handleFocus(key)}
                            rows={1}
                            style={{
                              overflow: "hidden",
                              height: "auto",
                            }}
                            onInput={(e) => {
                              e.target.style.height = "auto";
                              e.target.style.height =
                                e.target.scrollHeight + "px";
                            }}
                          />
                          {activeSuggestionBox === key && suggestions[key] && (
                            <SuggestionBox
                              suggestions={suggestions[key]}
                              onSuggestionClick={(suggestionObject) =>
                                handleSuggestionClick(key, suggestionObject)
                              }
                            />
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <p className="static-text">
                      {key === "certificateType"
                        ? (certificateTypeOptions.find(
                            (opt) => opt.value === cert[key]
                          )?.label ||
                            cert[key]) ??
                          "Không có"
                        : cert[key] ?? "Không có"}
                    </p>
                  )}
                </div>
              ))}

              <div className="detail-group">
                <label>Người tạo:</label>
                <p className="static-text">
                  {cert.createdBy ? cert.createdBy : "Không có"}{" "}
                </p>
              </div>
              <div className="detail-group">
                <label>Ngày tạo:</label>
                <p className="static-text">
                  {cert.createdAt ? formatDate(cert.createdAt) : "Không có"}
                </p>
              </div>
            </div>

            {/* Right column */}
            <div style={{ flex: 1 }}>
              <div className="detail-group">
                {isEditing ? (
                  <div className="form-group">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <label className="form-label" style={{ marginBottom: 0 }}>
                        Tags:
                      </label>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setShowAddTagModal(true)}
                        style={{
                          padding: "5px 10px",
                          fontSize: "14px",
                          borderRadius: "4px",
                        }}
                      >
                        + Tạo tag
                      </button>
                    </div>
                    <CreatableSelect
                      options={tagOptions}
                      isMulti
                      placeholder="Tìm và chọn tag hoặc gõ để tạo mới..."
                      menuPlacement="auto"
                      menuIsOpen={isMenuOpen}
                      onMenuOpen={() => setIsMenuOpen(true)}
                      onMenuClose={() => setIsMenuOpen(false)}
                      menuPosition="absolute"
                      menuPortalTarget={document.body}
                      styles={{
                        menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      }}
                      onChange={(selectedOptions) => {
                        setEditedCertificate((prev) => ({
                          ...prev,
                          tags: selectedOptions,
                        }));
                      }}
                      value={editedCertificate?.tags || []}
                      onCreateOption={handleCreateTag}
                      formatCreateLabel={(inputValue) =>
                        `Tạo tag mới: "${inputValue}"`
                      }
                    />
                  </div>
                ) : (
                  <>
                    <label>Tags:</label>
                    <ul className="static-text">
                      {cert.tags && cert.tags.length > 0 ? (
                        cert.tags.map((tag) => (
                          <li key={tag.id}>
                            <strong>{tag?.name}:</strong> {tag.description}
                          </li>
                        ))
                      ) : (
                        <li>Không có tag nào.</li>
                      )}
                    </ul>
                  </>
                )}
              </div>
              <div className="detail-group">
                <label>Kỹ năng ứng với chứng chỉ:</label>
                <ul className="static-text">
                  {selectedSkillList.length > 0 ? (
                    selectedSkillList.map((skill) => (
                      <li key={skill.skillId}>
                        <strong>{skill.skillName}</strong>: {skill.description}{" "}
                        {selectedSkillList.filter(
                          (s) => s.skillId === skill.skillId && s.isVerified
                        ).length > 0 && (
                          <span style={{ color: "green" }}>(Đã xác minh)</span>
                        )}
                      </li>
                    ))
                  ) : (
                    <li>Không có Chứng chỉ nào được xác nhận.</li>
                  )}
                </ul>
              </div>
              {isEditing && currentPermission?.CERTIFICATE?.canUpdate && (
                <>
                  <div
                    className="actions"
                    style={{ justifyContent: "flex-start" }}
                  >
                    <button
                      className="btn-primary btn"
                      onClick={() => {
                        setSkillIsHave(cert.validatedUserSkills);
                        OpenModalSelectedSkill();
                      }}
                    >
                      <span>Chỉnh sửa kỹ năng</span>
                    </button>
                  </div>
                </>
              )}
              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Ngày cấp: {"(Ngày/Tháng/Năm)"}</label>
                {isEditing ? (
                  <input
                    type="date"
                    value={toDateInputValue(editedCertificate.issueDate)}
                    onChange={(e) => {
                      setEditedCertificate((prev) => ({
                        ...prev,
                        issueDate: e.target.value,
                      }));
                    }}
                  />
                ) : (
                  <p className="static-text">
                    {cert.issueDate ? formatDate(cert.issueDate) : "Không có"}{" "}
                  </p>
                )}
              </div>
              <div className={isEditing ? "form-group" : "detail-group"}>
                <label>Ngày hết hạn: {"(Ngày/Tháng/Năm)"}</label>
                {isEditing ? (
                  <input
                    type="date"
                    value={toDateInputValue(editedCertificate.expiryDate)}
                    onChange={(e) =>
                      setEditedCertificate((prev) => ({
                        ...prev,
                        expiryDate: e.target.value,
                      }))
                    }
                  />
                ) : (
                  <p className="static-text">
                    {cert.expiryDate ? formatDate(cert.expiryDate) : "Không có"}
                  </p>
                )}
              </div>
              <div className="detail-group base-file-group">
                {isEditing ? (
                  <>
                    {certificateDetail.fileUrl && (
                      <div style={{ marginBottom: "10px" }}>
                        <p>File hiện tại:</p>
                        <img
                          className="certificate-file-preview"
                          src={
                            cert.fileUrl.endsWith(".pdf")
                              ? "https://upload.wikimedia.org/wikipedia/commons/8/87/PDF_file_icon.svg"
                              : cert.fileUrl
                          }
                          alt="Ảnh chứng chỉ hiện tại"
                          onClick={() => window.open(cert.fileUrl, "_blank")}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src =
                              "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png";
                          }}
                          style={{
                            width: "150px",
                            height: "auto",
                            objectFit: "cover",
                            cursor: "pointer",
                            border: "1px solid #ccc",
                            borderRadius: "6px",
                          }}
                        />
                      </div>
                    )}
                    <p>File sửa:</p>
                    <select
                      value={fileMode}
                      onChange={(e) => {
                        const choice = e.target.value;
                        setFileMode(choice);
                        if (choice === "upload") {
                          setEditedCertificate((prev) => ({
                            ...prev,
                            fileUrl: "",
                          }));
                        } else {
                          setFile(null);
                        }
                      }}
                      style={{ marginBottom: "10px" }}
                    >
                      <option
                        value="link"
                        onClick={() => {
                          setEditedCertificate((prev) => ({
                            ...prev,
                            fileUrl: certificateDetail.target.value,
                          }));
                        }}
                      >
                        Link tài liệu
                      </option>
                      <option value="upload">Tải lên từ máy</option>
                    </select>

                    {fileMode === "upload" ? (
                      <>
                        <input
                          type="file"
                          accept=".pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .jpg, .jpeg, .png, .gif, .tiff, .rar, .zip"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            const fileSizeLimit = 10 * 1024 * 1024; // 10MB in bytes
                            if (file && file.size <= fileSizeLimit) {
                              setFile(file);
                            } else {
                              alert("File không được vượt quá 10MB");
                              e.target.value = null; // Clear the input field
                            }
                          }}
                        />
                      </>
                    ) : (
                      <input
                        type="text"
                        placeholder="Dán link..."
                        value={editedCertificate.fileUrl || ""}
                        onChange={(e) =>
                          setEditedCertificate((prev) => ({
                            ...prev,
                            fileUrl: e.target.value,
                          }))
                        }
                      />
                    )}
                  </>
                ) : cert.fileUrl ? (
                  <>
                    <label>File:</label>
                    <img
                      className="certificate-file-preview"
                      src={
                        cert.fileUrl.endsWith(".pdf")
                          ? "https://upload.wikimedia.org/wikipedia/commons/8/87/PDF_file_icon.svg"
                          : cert.fileUrl
                      }
                      alt="Ảnh chứng chỉ"
                      onClick={() => window.open(cert.fileUrl, "_blank")}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                          "https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Google_Drive_icon_%282020%29.svg/1147px-Google_Drive_icon_%282020%29.svg.png";
                      }}
                      style={{
                        width: "150px",
                        height: "auto",
                        objectFit: "cover",
                        cursor: "pointer",
                      }}
                    />
                  </>
                ) : (
                  <p>Không có file</p>
                )}
                {fileMode === "upload" && file && (
                  <div className="file-preview-container">
                    <p>File đã chọn:</p>
                    {/* Check if the file type is an image to display a preview */}
                    {file.type.startsWith("image/") ? (
                      <a
                        href={URL.createObjectURL(file)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          style={{ width: "300px" }}
                          src={URL.createObjectURL(file)}
                          alt="File Preview"
                          className="file-preview-image"
                        />
                      </a>
                    ) : (
                      <a
                        href={URL.createObjectURL(file)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Xem file đã chọn
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="actions">
            <div style={{ flex: 1 }}>
              <div className="detail-group">
                <p style={{ marginBottom: "0", color: "#007bff" }}>
                  Người cập nhật: {cert.updatedBy ? cert.updatedBy : "Không có"}
                </p>
              </div>
              <div className="detail-group">
                <p style={{ marginBottom: "0", color: "#007bff" }}>
                  Ngày cập nhật:{" "}
                  {cert.updatedAt ? formatDate(cert.updatedAt) : "Không có"}
                </p>
              </div>
              <div className="detail-group">
                <p style={{ marginBottom: "0", color: "#007bff" }}>
                  Trạng thái xác minh:{" "}
                  <span
                    style={{
                      color:
                        certificateDetail.verificationStatus === "PENDING"
                          ? "orange"
                          : certificateDetail.verificationStatus === "VERIFIED"
                          ? "green"
                          : "red",
                      fontWeight: "bold",
                    }}
                  >
                    {certificateDetail.verificationStatus === "PENDING"
                      ? "Đang chờ xác minh"
                      : certificateDetail.verificationStatus === "VERIFIED"
                      ? "Đã xác minh"
                      : certificateDetail.verificationStatus === "REJECTED"
                      ? "Đã từ chối"
                      : "Không xác định"}
                  </span>
                </p>
              </div>
            </div>
            <div style={{ marginTop: "20px" }}>
              {isEditing ? (
                <>
                  <button className="btn btn-danger" onClick={handleCancelEdit}>
                    <FontAwesomeIcon icon={faTimes} />
                    Hủy
                  </button>
                  {currentPermission?.CERTIFICATE?.canUpdate ||
                  uid === userInfor?.userId ? (
                    <button className="btn btn-primary" onClick={handleSave}>
                      <FontAwesomeIcon icon={faSave} />
                      Lưu
                    </button>
                  ) : (
                    <>
                      {currentPermission?.CERTIFICATE?.canSendRequest &&
                        !uid === userInfor?.userId && (
                          <button
                            className="btn btn-secondary"
                            onClick={handleSave}
                          >
                            <FontAwesomeIcon icon={faPaperPlane} />
                            Gửi yêu cầu
                          </button>
                        )}
                    </>
                  )}
                </>
              ) : (
                <>
                  <div>
                    {currentPermission?.CERTIFICATE?.canApprove &&
                      certificateDetail.verificationStatus === "PENDING" && (
                        <button
                          className="btn btn-success"
                          onClick={() => handleApprove("VERIFIED")}
                        >
                          <FontAwesomeIcon icon={faCheck} />
                          Xác minh
                        </button>
                      )}
                    {currentPermission?.CERTIFICATE?.canApprove &&
                      certificateDetail.verificationStatus === "PENDING" && (
                        <button
                          className="btn btn-danger"
                          onClick={() => handleApprove("REJECTED")}
                        >
                          <FontAwesomeIcon icon={faTimes} />
                          Từ chối
                        </button>
                      )}
                  </div>
                  {(currentPermission?.CERTIFICATE?.canUpdate ||
                    currentPermission?.CERTIFICATE?.canSendRequest ||
                    uid === userInfor?.userId) && (
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: "8px" }}
                      onClick={() => setIsEditing(true)}
                    >
                      {" "}
                       <FontAwesomeIcon icon={faEdit} />
                      Chỉnh sửa
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <ModalAddTag
        show={showAddTagModal}
        onClose={() => setShowAddTagModal(false)}
        onCreate={handleNewTagCreated}
        API_BACK={API_BACK}
        accessToken={accessToken}
        initialTagName={newTagNameTemp}
      />
    </>
  );
}
