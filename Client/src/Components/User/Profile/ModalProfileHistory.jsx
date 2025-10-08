import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import "./../../../Styles/Experience/Experience.css"; // Bạn có thể dùng chung file CSS

// Ánh xạ từ tên trường trong API sang tên hiển thị Tiếng Việt
const fieldLabels = {
  phone: "Số điện thoại",
  taxId: "Mã số thuế",
  gender: "Giới tính",
  address: "Địa chỉ",
  lastName: "Họ",
  firstName: "Tên",
  dateOfBirth: "Ngày sinh",
  insuranceId: "Số bảo hiểm",
  identification: "Số CCCD/CMND",
  identificationIssueDate: "Ngày cấp CCCD/CMND",
  identificationExpiryDate: "Ngày hết hạn CCCD/CMND",
  identificationIssuePlace: "Nơi cấp CCCD/CMND",
};

// Hàm tiện ích để so sánh 2 phiên bản và tìm ra thay đổi
const getChanges = (prevVersion, currentVersion) => {
  // Bỏ qua phiên bản đầu tiên (thường là rỗng) hoặc nếu không có phiên bản trước đó
  if (!prevVersion || Object.keys(prevVersion).length === 0) {
    return ["Tạo hồ sơ ban đầu."];
  }

  const changes = [];
  // Lặp qua tất cả các trường có trong labels để so sánh
  for (const key in fieldLabels) {
    if (prevVersion[key] !== currentVersion[key]) {
      let from = prevVersion[key];
      let to = currentVersion[key];

      // Xử lý hiển thị cho các trường đặc biệt
      if (key === 'gender') {
        from = from ? 'Nam' : 'Nữ';
        to = to ? 'Nam' : 'Nữ';
      } else if (key.toLowerCase().includes('date')) {
        from = from ? new Date(from).toLocaleDateString('vi-VN') : 'Trống';
        to = to ? new Date(to).toLocaleDateString('vi-VN') : 'Trống';
      }

      changes.push(
        `${fieldLabels[key]} thay đổi từ "${from || 'Trống'}" thành "${to || 'Trống'}"`
      );
    }
  }

  return changes.length > 0 ? changes : ["Cập nhật thông tin (không thay đổi nội dung)."];
};


const ModalProfileHistory = ({ userId, show, onClose, API_BACK, accessToken }) => {
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (show && userId) {
      fetchHistory();
    }
  }, [show, userId]);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      // GIẢ ĐỊNH: Đây là API endpoint để lấy lịch sử hồ sơ.
      // Bạn cần thay thế bằng đường dẫn API chính xác của mình.
      const res = await axios.get(`${API_BACK}/logs/usersInfo/${userId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.data.success) {
        if(!res.data.data || res.data.data.length === 0) {
          setHistory([]);
          return;
        }
        const validHistory = res.data.data.filter(entry => entry && Object.keys(entry).length > 0);
        setHistory(validHistory || []);
      } else {
        setHistory([]);
      }
    } catch (err) {
      console.error("Lỗi khi lấy lịch sử hồ sơ:", err);
      toast.error(err.response?.data?.message || "Không thể tải lịch sử hồ sơ!");
    } finally {
      setIsLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: "1000px", width: "95%" }}>
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Lịch sử thay đổi hồ sơ</h2>
          <button className="modal-close-btn" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="modal-body" style={{ paddingTop: "0px !important" }}>
          {isLoading ? (
            <div className="modal-content" style={{ width: "100%" }}>
              <div
                className="spinner-container"
              >
                <div className="spinner"></div>
                <p>Đang tải thông tin...</p>
              </div>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>Phiên bản</th>
                  <th>Người cập nhật</th>
                  <th>Thời gian</th>
                  <th style={{ width: '50%' }}>Nội dung thay đổi</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(history) && history.length > 0 ? (
                  history.map((entry, index) => {
                    const previousEntry = history[index - 1] || null;
                    const changes = getChanges(previousEntry, entry);

                    return (
                      <tr key={entry.version}>
                        <td>{entry.version}</td>
                        <td>{entry.updatedBy}</td>
                        <td>{new Date(entry.updatedAt).toLocaleString("vi-VN")}</td>
                        <td style={{ textAlign: "left" }}>
                          {changes.length > 0 && (
                            <ul style={{ margin: 0, paddingLeft: '20px' }}>
                              {changes.map((change, i) => (
                                <li key={i}>{change}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan="4" style={{ textAlign: "center", padding: "20px" }}>
                      Không có lịch sử cập nhật.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalProfileHistory;