import React, { useState, useEffect, useRef, useContext } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faBan,
  faSave,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";
import Select from "react-select";
import CreatableSelect from "react-select/creatable"; // Import CreatableSelect
import { toast } from "react-toastify";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import ModalAddTag from "../../Category/Tag/ModalAddTag";

// --- Bắt đầu: Component và logic được sao chép từ CertificateDetail ---
const certificateTypeOptions = [
  { value: "BACHELORS", label: "Bằng Cử nhân" },
  { value: "ENGINEER", label: "Bằng kĩ sư" },
  { value: "MASTERS", label: "Bằng Thạc sĩ" },
  { value: "PHD", label: "Bằng Tiến sĩ" },
  { value: "OTHER", label: "Khác" },
];
const SuggestionBox = ({ suggestions, onSuggestionClick }) => {
  if (!suggestions || suggestions.length === 0) return null;
  return (
    <>
      <label className="suggestion-label">Gợi ý:</label>
      <ul className="suggestion-list">
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.id || index}
            onMouseDown={() => onSuggestionClick(suggestion)}
          >
            {suggestion.name}
          </li>
        ))}
      </ul>
    </>
  );
};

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

// --- Kết thúc: Component và logic được sao chép từ CertificateDetail ---

export default function CreateCertificateModal({
  onClose,
  onCreate,
  API_BACK,
  accessToken,
  show,
  uid,
  userInfor,
  selectedSkills,
  setSelectedSkills,
  cancel,
  currentPermission,
  setCancel,
  OpenModalSelectedSkill,
}) {
  const { accessToken: contextAccessToken } = useContext(AppContext);
  const [selectedSkillList, setSelectedSkillList] = useState([]);
  const [newCertificate, setNewCertificate] = useState({
    certificateType: "",
    name: "",
    institution: "",
    major: "",
    rank: "",
    issueDate: "",
    expiryDate: "",
    tagNames: [],
    fileUrl: "",
  });

  const [fileMode, setFileMode] = useState("link");
  const [file, setFile] = useState(null);
  const [tags, setTags] = useState([]);
  const scrollContainerRef = useRef(null);
  const suggestionWrapperRef = useRef(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // --- Bắt đầu: State và hooks cho tính năng Suggestion ---
  const [certificateStandards, setCertificateStandards] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [activeSuggestionBox, setActiveSuggestionBox] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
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
  // --- Kết thúc: State và hooks cho tính năng Suggestion ---

  // State mới cho modal tạo tag
  const [showAddTagModal, setShowAddTagModal] = useState(false);
  const [newTagNameTemp, setNewTagNameTemp] = useState("");

  const resetForm = () => {
    setNewCertificate({
      certificateType: "",
      name: "",
      institution: "",
      major: "",
      rank: "",
      issueDate: "",
      expiryDate: "",
      tagNames: [],
      fileUrl: "",
    });
    setSelectedSkills([]);
    setSelectedSkillList([]);
    setFile(null);
    setFileMode("link");
    setActiveSuggestionBox(null);
  };

  useEffect(() => {
    if (show) {
      fetchTagDropdown();
      fetchSuggestionData();
      resetForm();
    }
  }, [show]);

  useEffect(() => {
    const merged = selectedSkills.map((skill) => ({
      skillId: skill.skillId || skill.id,
      skillName: skill.name,
      description: skill.description,
    }));
    setSelectedSkillList(merged);
  }, [selectedSkills]);

  const fetchTagDropdown = async () => {
    try {
      const response = await axios.get(`${API_BACK}/certificate-tags/all`, {
        headers: { Authorization: `Bearer ${contextAccessToken}` },
      });
      setTags(response.data.data || []);
    } catch (error) {
      console.error("Error fetching tag dropdown:", error);
    }
  };

  const handleNewTagCreated = (newTag) => {
    fetchTagDropdown().then(() => {
      const newOption = {
        value: newTag.id,
        label: newTag.name,
      };
      setNewCertificate((prev) => ({
        ...prev,
        tagNames: [...prev.tagNames, newOption],
      }));
    });
    setShowAddTagModal(false);
  };

  // Logic mới: Xử lý khi người dùng nhập tag mới
  const handleCreateTag = (inputValue) => {
    setNewTagNameTemp(inputValue);
    setShowAddTagModal(true);
  };

  // --- Bắt đầu: Các hàm xử lý cho Suggestion ---
  const fetchSuggestionData = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(
        `${API_BACK}/certificate-standards/all`,
        {
          headers: { Authorization: `Bearer ${contextAccessToken}` },
        }
      );
      if (response.data.success) {
        setCertificateStandards(response.data.data || []);
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Error fetching suggestion data:", error);
      toast.error("Không thể tải dữ liệu gợi ý chứng chỉ.");
      setIsLoading(false);
    }
  };

  const getSuggestionsForField = (fieldName, formState) => {
    let list = [];
    if (fieldName === "name") {
      list = [...new Set(certificateStandards.map((s) => s.name))];
    } else if (fieldName === "certificateType") {
      const types = certificateStandards
        .filter((s) => s.name === formState.name)
        .map((s) => s.type);
      list = [...new Set(types)];
    } else if (fieldName === "institution") {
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
  };

  const handleInputChange = (e) => {
    const { name: fieldName, value } = e.target;
    setNewCertificate((prev) => ({ ...prev, [fieldName]: value }));
    const baseSuggestionList = getSuggestionsForField(
      fieldName,
      newCertificate
    );
    if (value) {
      const filteredList = baseSuggestionList.filter((item) =>
        item.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredSuggestions(
        filteredList.map((item) => ({ name: item, id: item }))
      );
    } else {
      setFilteredSuggestions(
        baseSuggestionList.map((item) => ({ name: item, id: item }))
      );
    }
    setActiveSuggestionBox(fieldName);
  };

  const handleSuggestionClick = (fieldName, suggestionObject) => {
    // Cập nhật state bằng một hàm callback để đảm bảo sử dụng giá trị state mới nhất
    setNewCertificate((prev) => {
      const newCert = { ...prev, [fieldName]: suggestionObject.name };

      if (fieldName === "name") {
        // Tìm dữ liệu tương ứng trong mảng certificateStandards
        const matchedStandard = certificateStandards.find(
          (s) => s.name === suggestionObject.name
        );
        if (matchedStandard) {
          // Tự động điền các trường liên quan
          newCert.certificateType = matchedStandard.type;
          newCert.institution = matchedStandard.issuingOrganization;
        }
      }
      return newCert;
    });
    // Sau khi chọn, ẩn hộp gợi ý
    setFilteredSuggestions([]);
    setActiveSuggestionBox(null);
  };

  const handleFocus = (fieldName) => {
    const fullSuggestionList = getSuggestionsForField(
      fieldName,
      newCertificate
    );
    setFilteredSuggestions(
      fullSuggestionList.map((item) => ({ name: item, id: item }))
    );
    setActiveSuggestionBox(fieldName);
  };
  // --- Kết thúc: Các hàm xử lý cho Suggestion ---

  const handleSubmit = async () => {
    if (
      new Date(newCertificate?.expiryDate) < new Date(newCertificate?.issueDate)
    ) {
      toast.error("Ngày hết hạn không được trước ngày cấp.");
      return;
    }

    if (!newCertificate.name || newCertificate.name.trim() === "") {
      toast.error("Vui lòng nhập tên chứng chỉ!");
      return; // Dừng hàm nếu tên bị trống
    }

    if (!newCertificate?.issueDate || newCertificate?.issueDate.trim() === "") {
      toast.error("Vui lòng nhập ngày cấp!");
      return;
    }

    const confirmSave = window.confirm("Bạn có chắc muốn tạo chứng chỉ này?");
    if (!confirmSave) return;

    try {
      const formData = new FormData();
      const dataJson = {
        ...newCertificate,
        userId: Number(uid),
        tagNames: newCertificate.tagNames.map((tag) => tag.label),
        validatedUserSkillIds: selectedSkillList.map((skill) => skill.skillId),
      };
      if (fileMode === "upload" && file) {
        formData.append("file", file);
      } else if (fileMode === "link" && newCertificate.fileUrl) {
        dataJson.fileUrl = newCertificate.fileUrl;
      }
      formData.append("data", JSON.stringify(dataJson));
      await axios.post(`${API_BACK}/users/${uid}/certificates`, formData, {
        headers: {
          Authorization: `Bearer ${contextAccessToken}`,
        },
        params: {
          userId: Number(uid),
        },
      });
      toast.success("Tạo chứng chỉ thành công!");
      onCreate();
      onClose();
    } catch (error) {
      console.error("Error creating certificate:", error);
      toast.error(
        error.response?.data?.message || "Có lỗi xảy ra khi tạo chứng chỉ."
      );
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
      if (isMenuOpen) setIsMenuOpen(false);
    };
    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [isMenuOpen]);

  if (!show) return null;
  if (isLoading || !currentPermission) {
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

  return (
    <>
      <div className="modal-overlay">
        <div
          className="modal-content fixed-layout"
          style={{ maxWidth: "900px", width: "95%" }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <h2 style={{ justifyContent: "center" }}>Tạo chứng chỉ mới</h2>
            </div>
            <button
              className="modal-close-btn"
              onClick={() => {
                setCancel(!cancel);
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>

          <div
            className="modal-body"
            ref={scrollContainerRef}
            style={{ display: "flex", gap: "20px" }}
          >
            {/* Left Column */}
            <div style={{ flex: 1 }}>
              {[
                { label: "Tên chứng chỉ", key: "name" },
                { label: "Loại chứng chỉ", key: "certificateType" },
                { label: "Tổ chức cấp", key: "institution" },
                { label: "Chuyên ngành", key: "major" },
                { label: "Xếp loại (Rank)", key: "rank" },
              ].map(({ label, key }) => (
                <div
                  className="form-group"
                  key={key}
                  ref={
                    key !== "certificateType" && key === activeSuggestionBox
                      ? suggestionWrapperRef
                      : null
                  }
                >
                  <label>{label}:</label>
                  {key === "certificateType" ? (
                    <select
                      name={key}
                      value={newCertificate[key] || ""}
                      onChange={handleInputChange}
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
                        value={newCertificate[key] || ""}
                        onChange={handleInputChange}
                        onFocus={() => handleFocus(key)}
                        placeholder={`Nhập ${label.toLowerCase()}...`}
                        rows={1}
                        style={{
                          overflow: "hidden",
                          resize: "none",
                          height: "auto",
                        }}
                        onInput={(e) => {
                          e.target.style.height = "auto";
                          e.target.style.height = e.target.scrollHeight + "px";
                        }}
                      />
                      {activeSuggestionBox === key && (
                        <SuggestionBox
                          suggestions={filteredSuggestions}
                          onSuggestionClick={(suggestionObject) =>
                            handleSuggestionClick(key, suggestionObject)
                          }
                        />
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Right Column */}
            <div style={{ flex: 1 }}>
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
                    + Thêm tag
                  </button>
                </div>
                <CreatableSelect
                  isMulti
                  options={tags.map((t) => ({ value: t.id, label: t.name }))}
                  placeholder="Tìm và chọn tag hoặc gõ để tạo mới..."
                  menuPlacement="auto"
                  menuIsOpen={isMenuOpen}
                  onMenuOpen={() => setIsMenuOpen(true)}
                  onMenuClose={() => setIsMenuOpen(false)}
                  menuPosition="absolute"
                  menuPortalTarget={document.body}
                  styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                  onChange={(selected) =>
                    setNewCertificate((prev) => ({
                      ...prev,
                      tagNames: selected || [],
                    }))
                  }
                  value={newCertificate.tagNames}
                  onCreateOption={handleCreateTag}
                  formatCreateLabel={(inputValue) =>
                    `Tạo tag mới: "${inputValue}"`
                  }
                />
              </div>

              <div className="detail-group">
                <label>Kỹ năng ứng với chứng chỉ:</label>
                <ul className="static-text">
                  {selectedSkillList.length > 0 ? (
                    selectedSkillList.map((skill) => (
                      <li key={skill.skillId}>
                        <strong>{skill.skillName}</strong>: {skill.description}
                      </li>
                    ))
                  ) : (
                    <li>Chưa có kỹ năng nào được chọn.</li>
                  )}
                </ul>
              </div>
              <div
                className="actions"
                style={{
                  justifyContent: "flex-start",
                  paddingLeft: 0,
                  marginTop: "-10px",
                  marginBottom: "10px",
                }}
              >
                <button
                  className="btn btn-primary"
                  onClick={OpenModalSelectedSkill}
                >
                  <span>Chọn kỹ năng</span>
                </button>
              </div>

              <div className="form-group">
                <label>Ngày cấp: {"(Ngày/Tháng/Năm)"}</label>
                <input
                  type="date"
                  value={newCertificate.issueDate}
                  onChange={(e) =>
                    setNewCertificate((prev) => ({
                      ...prev,
                      issueDate: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="form-group">
                <label>Ngày hết hạn: {"(Ngày/Tháng/Năm)"}</label>
                <input
                  type="date"
                  value={newCertificate.expiryDate}
                  onChange={(e) =>
                    setNewCertificate((prev) => ({
                      ...prev,
                      expiryDate: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="form-group base-file-group">
                <label>File đính kèm:</label>
                <select
                  value={fileMode}
                  onChange={(e) => {
                    const choice = e.target.value;
                    setFileMode(choice);
                    if (choice === "upload") {
                      setNewCertificate((prev) => ({ ...prev, fileUrl: "" }));
                      // Clear the link when switching to upload
                    } else {
                      setFile(null); // Clear the file when switching to link mode
                    }
                  }}
                >
                  <option value="link">Nhập link Google Drive</option>
                  <option value="upload">Tải lên file từ máy</option>
                </select>

                {fileMode === "upload" ? (
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setFile(e.target.files[0])}
                  />
                ) : (
                  <input
                    type="text"
                    placeholder="Dán link Google Drive..."
                    value={newCertificate?.fileUrl || ""}
                    onChange={(e) =>
                      setNewCertificate((prev) => ({
                        ...prev,
                        fileUrl: e.target.value,
                      }))
                    }
                  />
                )}

                {/* --- New Code for Preview --- */}
                {/* Conditional rendering for the preview area */}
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

                {fileMode === "link" && newCertificate?.fileUrl && (
                  <div className="file-preview-container">
                    <p>Link đã nhập:</p>
                    <a
                      href={newCertificate.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Xem Link
                    </a>
                  </div>
                )}
                {/* --- End of New Code --- */}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="actions">
            <button
              className="btn btn-danger"
              onClick={() => {
                setCancel(!cancel);
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faBan} />
              Hủy
            </button>
            {currentPermission?.CERTIFICATE?.canCreate ||
            userInfor?.userId === uid ? (
              <button className="btn btn-primary" onClick={handleSubmit}>
                <FontAwesomeIcon icon={faSave} />
                Tạo
              </button>
            ) : (
              <>
                {currentPermission?.CERTIFICATE?.canSendRequest && (
                  <button className="btn btn-primary" onClick={handleSubmit}>
                    <FontAwesomeIcon icon={faPaperPlane} />
                    Gửi yêu cầu
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <ModalAddTag
        show={showAddTagModal}
        onClose={() => setShowAddTagModal(false)}
        onCreate={handleNewTagCreated}
        API_BACK={API_BACK}
        accessToken={accessToken}
        initialTagName={newTagNameTemp} // Truyền tên tag mới vào modal
      />
    </>
  );
}
