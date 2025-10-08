import axios from "axios";
import React, { useEffect, useState } from "react";
import "./../Styles/UserSearch.css";
import { toast } from "react-toastify";
import ModalAddSkill from "./Category/Skill/ModalAddSkill";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faCheck } from "@fortawesome/free-solid-svg-icons";
export default function SkillSearchModal({
  show,
  onClose,
  onSelectSkills,
  API_BACK,
  accessToken,
  skillIsHave,
  cancel,
  setCancel,
  uid,
  add,
  selectedSkillAdd,
  notCreate,
}) {
  const [skills, setSkills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState(""); // State mới
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [skillsOfUser, setSkillsOfUser] = useState([]);
  const [showAddSkillModal, setShowAddSkillModal] = useState(false);

  useEffect(() => {
    if (!add) {
      setSelectedSkills(skillIsHave || []);
    }
    setCancel(false);
  }, [skillIsHave, cancel, add, setCancel]);

  useEffect(() => {
    if (add) {
      setSelectedSkills(selectedSkillAdd || []);
      fetchUserSkills();
    }
  }, [add, selectedSkillAdd, uid, accessToken]);

  // useEffect này giờ sẽ lắng nghe submittedSearchTerm thay vì searchTerm
  useEffect(() => {
    if (show) {
      fetchData();
    }
  }, [show, page, submittedSearchTerm, add, skillIsHave]);

  const fetchUserSkills = async () => {
    try {
      const response = await axios.get(`${API_BACK}/users/${uid}/skills`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.data.success) {
        const existingSkills = response.data.data.data || [];
        setSkillsOfUser(existingSkills.map((s) => s.skillId || s.id));
      }
    } catch (error) {
      console.error("Error fetching user skills:", error);
      toast.error(
        "Lỗi khi lấy kỹ năng của người dùng: " + error.response.data.message
      );
    }
  };

  const fetchData = async () => {
    try {
      let response = null;

      if (add) {
        response = await axios.get(`${API_BACK}/skills`, {
          params: {
            search: submittedSearchTerm, // Sử dụng submittedSearchTerm
            page,
            size: 9,
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (response.data.success) {
          const allSkills = response.data.data.data || [];
          const normalized = allSkills.map((s) => ({
            id: s.id,
            skillId: s.id,
            skillName: s.name,
            description: s.description,
          }));
          setSkills(normalized);
          setTotalPages(response.data.data.totalPages || 1);
        }
      } else {
        response = await axios.get(`${API_BACK}/users/${uid}/skills`, {
          params: {
            search: submittedSearchTerm, // Sử dụng submittedSearchTerm
            page,
            size: 9,
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (response.data.success) {
          const userSkills = response.data.data.data || [];
          setSkills(userSkills);
          setTotalPages(response.data.data.totalPages || 1);
        }
      }
    } catch (error) {
      toast.error(
        "Lỗi khi tải kỹ năng: " +
          (error.response?.data?.message || error.message)
      );
      console.error("Error fetching skills:", error);
    }
  };

  const handleSearch = () => {
    setSubmittedSearchTerm(searchTerm);
    setPage(0); // Reset về trang đầu khi tìm kiếm
  };

  const handleCreateSkillSuccess = () => {
    setShowAddSkillModal(false);
    fetchData(); // Tải lại danh sách kỹ năng sau khi tạo thành công
  };

  const toggleSelectSkill = (skill) => {
    const exists = selectedSkills.some(
      (s) => (s.skillId || s.id) === (skill.skillId || skill.id)
    );

    if (exists) {
      setSelectedSkills((prev) =>
        prev.filter((s) => (s.skillId || s.id) !== (skill.skillId || skill.id))
      );
    } else {
      const newSkill = {
        id: skill.id,
        skillId: skill.skillId ?? skill.id,
        skillName: skill.skillName ?? skill.name,
        description: skill.description,
      };

      if (add) {
        setSelectedSkills([newSkill]);
      } else {
        setSelectedSkills((prev) => [...prev, newSkill]);
      }
    }
  };

  if (!show) return null;

  return (
    <>
      <div className="user-search-modal-overlay" style={{ zIndex: 1002 }}>
        <div
          className="user-search-modal-box"
          style={{ width: "800px", maxWidth: "90%", zIndex: 1002 }}
        >
          <button className="user-search-modal-box-close" onClick={onClose}>
            &times;
          </button>
          <h2 className="user-search-modal-box-title">Tìm kỹ năng</h2>

          <div className="search-container_header" style={{ width: "60%" }}>
            <input
              className="search-container_header_input"
              placeholder="Tìm kiếm kỹ năng theo tên kĩ năng"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearch();
                }
              }}
            />
            <button
              className="btn btn-primary"
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={handleSearch}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>

          <div
            className="user-search-list-container"
            style={{ gap: "10px !important" }}
          >
            {skills.length > 0 ? (
              skills.map((skill) => {
                const isSelected = selectedSkills.some(
                  (s) => s.id === skill.id
                );
                const isAlreadyOwned =
                  add && skillsOfUser.includes(skill.skillId || skill.id);

                if (isAlreadyOwned) return null;

                return (
                  <div
                    key={skill.skillId || skill.id}
                    className={`user-search-card group ${
                      isSelected ? "selected-user" : ""
                    }`}
                    onClick={() => toggleSelectSkill(skill)}
                    title={`${skill.skillName || skill.name} - ${
                      skill.description || "Không có mô tả"
                    }`}
                    style={{ borderRadius: "10px" }}
                  >
                    <div className="user-search-info">
                      <div className="user-search-name">
                        {skill.skillName || skill.name}
                      </div>
                      <div className="user-search-username">
                        {skill.description}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="selected-checkmark">&#10003;</div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-gray-500">Không tìm thấy kỹ năng nào.</div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="pagination-controls">
              <button
                className="pagination-button"
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                disabled={page === 0}
              >
                ←
              </button>
              {Array.from({ length: totalPages }, (_, i) => i)
                .slice(Math.max(0, page - 2), Math.min(totalPages, page + 3))
                .map((i) => (
                  <button
                    key={i}
                    className={`pagination-button ${
                      i === page ? "active" : ""
                    }`}
                    onClick={() => setPage(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              <button
                className="pagination-button"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
                disabled={page >= totalPages - 1}
              >
                →
              </button>
            </div>
          )}

          <div className="user-search-modal-actions">
            {!notCreate && (
              <button
                className="user-search-modal-select-button btn btn-primary"
                onClick={() => setShowAddSkillModal(true)}
                style={{ marginRight: "10px" }}
              >
                + Tạo kỹ năng
              </button>
            )}
            <button
              className="user-search-modal-select-button btn btn-success"
              onClick={() => {
                const mergedSkillsMap = {};
                selectedSkills.forEach((skill) => {
                  mergedSkillsMap[skill.id] = {
                    id: skill.id,
                    name: skill.skillName,
                    description: skill.description,
                  };
                });
                const finalSkills = Object.values(mergedSkillsMap);
                if (finalSkills.length === 0 && !add) {
                  toast.error("Vui lòng chọn ít nhất một kỹ năng.");
                  return;
                }
                onSelectSkills(finalSkills);
                onClose();
              }}
            >
              <FontAwesomeIcon icon={faCheck} />
              Chọn kỹ năng
            </button>
          </div>
        </div>
      </div>
      <ModalAddSkill
        show={showAddSkillModal}
        onClose={() => setShowAddSkillModal(false)}
        onSave={handleCreateSkillSuccess}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
    </>
  );
}
