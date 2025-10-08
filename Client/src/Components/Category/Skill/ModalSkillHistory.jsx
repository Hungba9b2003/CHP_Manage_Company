import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";

/**
 * Component Modal hiển thị lịch sử thay đổi của một kỹ năng.
 * @param {object} props
 * @param {string|number} props.id - ID của user-skill để lấy lịch sử.
 * @param {boolean} props.show - Biến state để điều khiển hiển thị modal.
 * @param {Function} props.onClose - Hàm để đóng modal.
 * @param {string} props.API_BACK - URL gốc của API backend.
 * @param {string} props.accessToken - Access token để xác thực API.
 */
const ModalSkillHistory = ({ id, show, onClose, API_BACK, accessToken }) => {
    const [history, setHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        // Chỉ fetch dữ liệu khi modal được yêu cầu hiển thị và có ID
        if (show && id) {
            const fetchHistory = async () => {
                setIsLoading(true);
                try {
                    const res = await axios.get(`${API_BACK}/logs/user-skills/${id}/history`, {
                        headers: {
                            Authorization: `Bearer ${accessToken}`,
                        },
                    });
                    setHistory(res.data?.data || []);
                } catch (err) {
                    console.error("Lỗi khi lấy lịch sử kỹ năng:", err);
                    toast.error(err.response?.data?.message || "Không thể tải lịch sử kỹ năng!");
                    setHistory([]); // Reset history khi có lỗi
                } finally {
                    setIsLoading(false);
                }
            };

            fetchHistory();
        }
    }, [show, id, API_BACK, accessToken]); // Thêm các dependencies cần thiết

    // Không render gì cả nếu không được yêu cầu hiển thị
    if (!show) {
        return null;
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" style={{ maxWidth: "1000px", width: "95%" }} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 style={{ margin: 0 }}>Lịch sử thay đổi kỹ năng</h2>
                    <button className="modal-close-btn" onClick={onClose} title="Đóng">
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                </div>

                <div className="modal-body">
                    <table className="history-table">
                        <thead>
                            <tr>
                                {/* Kết hợp các cột từ cả 2 phiên bản */}
                                <th style={{ width: "8%" }}>Phiên bản</th>
                                <th style={{ width: "15%" }}>Người cập nhật</th>
                                <th style={{ width: "15%" }}>Thời gian</th>
                                <th style={{ width: "17%" }}>Tên kỹ năng</th>
                                <th style={{ width: "35%" }}>Mô tả</th>
                                <th style={{ width: "10%" }}>Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: "center", padding: "20px" }}>Đang tải...</td>
                                </tr>
                            ) : Array.isArray(history) && history.length > 0 ? (
                                history.map((entry) => (
                                    // Dùng ID duy nhất của entry làm key nếu có, nếu không thì version
                                    <tr key={entry.id || entry.version}>
                                        <td>{entry.version}</td>
                                        <td>{entry.updatedBy}</td>
                                        <td>{new Date(entry.updatedAt).toLocaleString("vi-VN")}</td>
                                        <td>{entry.name}</td>
                                        <td style={{ whiteSpace: "pre-wrap", textAlign: "left" }}>{entry.description}</td>
                                        <td>
                                            <span style={{
                                                color: entry.isVerified ? '#28a745' : '#dc3545',
                                                fontWeight: 'bold'
                                            }}>
                                                {entry.isVerified ? "Đã xác minh" : "Chưa xác minh"}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    {/* Cập nhật colSpan cho đúng với số lượng cột mới */}
                                    <td colSpan="6" style={{ textAlign: "center", padding: "20px" }}>
                                        Không có lịch sử cập nhật.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ModalSkillHistory;