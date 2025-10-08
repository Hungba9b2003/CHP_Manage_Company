import axios from "axios";
import React, { useEffect, useState } from "react";
import "./../Styles/UserSearch.css"; // Import file CSS
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faTimes } from "@fortawesome/free-solid-svg-icons";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
export default function UserSearchModal({
  show,
  onClose,
  onSelectUser,
  API_BACK,
  accessToken,
}) {
  const [userList, setUserList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [submittedSearchTerm, setSubmittedSearchTerm] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState(null);
  const [zoomedImage, setZoomedImage] = useState(null);
  const handleZoomImage = (imgUrl) => {
    setZoomedImage(imgUrl);
  };
  useEffect(() => {
    if (show) {
      fetchData();
    }
  }, [show, page, submittedSearchTerm]);

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API_BACK}/users/list`, {
        params: {
          searchTerm: submittedSearchTerm,
          page: page,
          size: 8,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      setTotalPages(response.data.data.totalPages || 1);
      if (response.data.success) {
        setUserList(response.data.data.data || []);
      }
    } catch (error) {
      toast.error(
        "Lỗi khi tìm kiếm người dùng: " + error.response.data.message
      );
    }
  };

  const handleSearchClick = () => {
    setSubmittedSearchTerm(searchTerm);
    setPage(0); // Reset về trang đầu khi tìm kiếm
  };

  if (!show) return null;

  return createPortal(
    <>
      {zoomedImage && (
        <div
          className="image-zoom-overlay"
          onClick={() => setZoomedImage(null)}
        >
          <img src={zoomedImage} alt="Zoomed" className="image-zoomed" />
        </div>
      )}
      <div className="modal-overlay" style={{ zIndex: 1004 }}>
        <div className="user-search-modal-box">
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <h2 className="user-search-modal-box-title">Tìm người dùng</h2>
          <div className="search-container_header" style={{ width: "60%" }}>
            <input
              className="search-container_header_input"
              placeholder="Tìm theo tên, username"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSearchClick();
                }
              }}
            />
            <button
              className="btn btn-primary"
              style={{ width: "50px", height: "40px", marginRight: "0px" }}
              onClick={handleSearchClick}
            >
              <FontAwesomeIcon icon={faSearch} />
            </button>
          </div>

          <div className="user-search-list-container">
            {userList.length > 0 ? (
              userList.map((user) => {
                const isSelected = selectedUser?.userId === user.userId;
                return (
                  <div
                    key={user.userId}
                    className={`user-search-card group ${
                      isSelected ? "selected-user" : ""
                    }`}
                    onClick={() => {
                      setSelectedUser(user);
                    }}
                  >
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="user-search-avatar"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleZoomImage(user.avatarUrl);
                      }}
                    />
                    <div className="user-search-info">
                      <div className="user-search-name">{user.fullName}</div>
                      <div className="user-search-username">
                        {user.username}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="selected-checkmark">
                        &#10003; {/* biểu tượng tích (checkmark) */}
                      </div>
                    )}
                    <div className="user-search-tooltip">
                      <div>
                        <strong>Họ tên:</strong> {user.fullName}
                      </div>
                      <div>
                        <strong>Username:</strong> {user.username}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-gray-500">
                Không tìm thấy người dùng nào.
              </div>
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
            <button
              className="user-search-modal-select-button"
              onClick={() => {
                if (selectedUser) {
                  onSelectUser(selectedUser);
                  onClose();
                } else {
                  toast.error("Vui lòng chọn người dùng.");
                }
              }}
            >
              Chọn
            </button>
          </div>
        </div>
      </div>
    </>,
    document.getElementById("modal-root")
  );
}
