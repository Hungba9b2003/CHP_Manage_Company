import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./../../../Styles/Skill/Skill.css";
import {
  faEye,
  faTrash,
  faClockRotateLeft,
  faAngleLeft,
  faAngleRight,
  faSearch,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import ModalAddSkill from "./ModalAddSkill";
import ModalViewDetail from "./ModalSkillDetail";
import { toast } from "react-toastify";
import { min } from "moment";
import { Modal } from "react-bootstrap";
import ModalSkillHistory from "./ModalSkillHistory";

const SkillList = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // Số lượng nhân sự hiển thị mỗi trang
  const [totalPages, setTotalPages] = useState(1);
  const [indexOfFirstPage, setIndexOfFirstPage] = useState(0);
  const [skills, setSkills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [inputValue, setInputValue] = useState(""); // State mới cho input
  const [selectedSkillId, setSelectedSkillId] = useState(null);
  const [modalAdd, setModalAdd] = useState(false);
  const { API_BACK, accessToken, currentPermission } = useContext(AppContext);
  const [modalHistory, setModalHistory] = useState(false);
  const [modalViewDetail, setModalViewDetail] = useState(false);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedDepartmentHead, setSelectedDepartmentHead] = useState(null);

  const changePage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };
  // Hàm xử lý khi nhấn nút tìm kiếm hoặc Enter
  const handleSearch = () => {
    setSearchTerm(inputValue); // Cập nhật searchTerm chỉ khi người dùng bấm nút
    setCurrentPage(1); // Luôn trở về trang 1 khi tìm kiếm mới
  };

  const fetchSkillList = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get(`${API_BACK}/skills`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        params: {
          search: searchTerm,
          sortBy: "name",
          size: itemsPerPage,
          page: currentPage - 1,
        },
      });
      if (res.data.success) {
        setSkills(res.data.data.data || []);
        setTotalPages(res.data.data.totalPages || 1);
        setIndexOfFirstPage(res.data.data.pageSize * (currentPage - 1) || 0);
        setIsLoading(false);
      } else {
        toast.error(res.data.message || "Không lấy được lịch sử Kỹ năng.");
      }
    } catch (error) {
      let errorMessage = "Cập nhật thất bại.";
      const responseData = error?.response?.data;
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
      toast.error(errorMessage);
      setIsLoading(false);
    }
  };

  // useEffect chỉ lắng nghe các dependency cần thiết
  useEffect(() => {
    fetchSkillList();
  }, [currentPage, accessToken, searchTerm]);

  const handleDeleteSkill = async (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa kỹ năng này?")) {
      try {
        const res = await axios.delete(`${API_BACK}/skills/${id}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (res.data.success) {
          toast.success("Xóa kỹ năng thành công!");
          fetchSkillList();
          changePage(1);
        } else {
          toast.error(res.data.message || "Không thể xóa kỹ năng này.");
        }
      } catch (err) {
        console.error("Lỗi khi xóa kỹ năng:", err);
        const errorMessage =
          err?.response?.data?.message || "Có lỗi xảy ra khi xóa kỹ năng.";
        toast.error(errorMessage);
      }
    }
  };

  const fetchSkillHistory = async (id) => {
    try {
      const res = await axios.get(`${API_BACK}/logs/skills/${id}/history`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.data.success) {
        setHistory(res.data.data || []);
        setModalHistory(true);
      } else {
        toast.error(res.data.message || "Không lấy được lịch sử kỹ năng.");
      }
    } catch (err) {
      console.error("Lỗi khi lấy lịch sử kỹ năng:", err);
      const errorMessage =
        err?.response?.data?.message || "Đã xảy ra lỗi khi lấy lịch sử.";
      toast.error(errorMessage);
    }
  };

  const headers = [
    {
      key: "stt",
      label: "STT",
      sortable: false,
      width: "5%",
      minWidth: "50px",
    },
    {
      key: "skillName",
      label: "Tên kĩ năng",
      sortable: true,
      width: "10%",
      minWidth: "50px",
    },
    {
      key: "description",
      label: "Mô tả",
      sortable: true,
      width: "30%",
      minWidth: "250px",
    },
    {
      key: "actions",
      label: "Hành động",
      sortable: false,
      width: "20%",
      minWidth: "300px",
      align: "center",
    },
  ];
  if (isLoading || !currentPermission) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div
          className="spinner-container"
          style={{ padding: "50px", textAlign: "center" }}
        >
          <div className="spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  }
  if (!currentPermission.SKILL?.canView) {
    return (
      <div className="modal-content" style={{ width: "100%" }}>
        <div className="no-permission">
          <h2>Bạn không có quyền xem danh sách kỹ năng.</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="base-container">
      <div className="base-header">
        <div className="base-actions">
          <div className="search-container_header">
            <input
              className="search-container_header_input"
              placeholder="Tìm kiếm kĩ năng"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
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
          {currentPermission.SKILL?.canCreate && (
            <button
              className="btn btn-primary"
              onClick={() => setModalAdd(true)}
            >
              + Tạo kĩ năng
            </button>
          )}
        </div>
      </div>
      <div className="table-wrapper" style={{ height: "58vh" }}>
        <table className="table-custom">
          <thead>
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  style={{
                    width: header.width,
                    textAlign: header.align,
                    minWidth: header.minWidth || "left",
                  }}
                  className={header.sortable ? "sortable-header" : ""}
                >
                  {header.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {skills.length > 0 ? (
              skills.map((skill, index) => (
                <tr key={skill.id}>
                  <td>{indexOfFirstPage + index + 1}</td>
                  <td>{skill.name}</td>
                  <td>{skill.description}</td>
                  <td>
                    <div className="action-buttons">
                      {currentPermission?.SKILL?.canView && (
                        <button
                          className="btn btn-primary"
                          onClick={() => {
                            setSelectedSkillId(skill.id);
                            setModalViewDetail(true);
                          }}
                        >
                          <FontAwesomeIcon icon={faEye} /> Xem
                        </button>
                      )}
                      {currentPermission?.AUDIT_LOG?.canView && (
                        <button
                          className="btn btn-secondary"
                          onClick={() => fetchSkillHistory(skill.id)}
                        >
                          <FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử
                        </button>
                      )}
                      {currentPermission?.SKILL?.canDelete && (
                        <button
                          className="btn btn-danger"
                          style={{ marginRight: "0px" }}
                          onClick={async () => {
                            await handleDeleteSkill(skill.id);
                          }}
                        >
                          <FontAwesomeIcon icon={faTrash} /> Xóa
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" style={{ textAlign: "center" }}>
                  Không có kỹ năng nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalHistory && (
        <ModalSkillHistory
          show={modalHistory}
          onClose={() => setModalHistory(false)}
          history={history}
          id={selectedSkillId}
          API_BACK={API_BACK}
          accessToken={accessToken}
        />
      )}

      {totalPages > 1 && (
        <div className="employees-pagination">
          <button
            className="btn-pagination"
            disabled={currentPage === 1}
            onClick={() => changePage(currentPage - 1)}
          >
            <FontAwesomeIcon icon={faAngleLeft} />
          </button>

          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1;
            const isActive = currentPage === page;
            return (
              <button
                key={page}
                className={`btn-pagination ${isActive ? "active" : ""}`}
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            );
          })}

          <button
            className="btn-pagination"
            disabled={currentPage === totalPages}
            onClick={() => changePage(currentPage + 1)}
          >
            <FontAwesomeIcon icon={faAngleRight} />
          </button>
        </div>
      )}

      <ModalAddSkill
        show={modalAdd}
        onClose={() => {
          setModalAdd(false);
        }}
        onSave={() => {
          setModalAdd(false);
          fetchSkillList();
          changePage(1);
        }}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
      <ModalViewDetail
        show={modalViewDetail}
        id={selectedSkillId}
        onClose={() => setModalViewDetail(false)}
        history={history}
        onSave={() => {
          setModalViewDetail(false);
          fetchSkillList();
          changePage(1);
        }}
        API_BACK={API_BACK}
        accessToken={accessToken}
      />
    </div>
  );
};

export default SkillList;
