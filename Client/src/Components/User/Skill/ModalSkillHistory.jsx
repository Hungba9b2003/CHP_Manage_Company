import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";



// Đổi tên component, prop `id` ở đây sẽ là userSkillId
const ModalSkillHistory = ({ id, show, onClose, API_BACK, accessToken }) => {
    const [history, setHistory] = useState([]);

    useEffect(() => {
        // Chỉ fetch khi modal được hiển thị và có `id`
        if (show && id) {
            fetchHistory();
        }
    }, [show, id]);

    const fetchHistory = async () => {
        try {
            // THAY ĐỔI: Cập nhật lại đường dẫn API
            const res = await axios.get(`${API_BACK}/logs/user-skills/${id}/history`, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });
            if (res.data.success) {
                setHistory(res.data.data || []);
            } else {
                setHistory([]);
            }
        } catch (err) {
            console.error("Lỗi khi lấy lịch sử kỹ năng:", err);
            toast.error(err.response?.data?.message || "Không thể tải lịch sử kỹ năng!");
        }
    };

    if (!show) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "900px", width: "95%" }}>
                <div className="modal-header">
                    {/* THAY ĐỔI: Cập nhật tiêu đề */}
                    <h2 style={{ margin: 0 }}>Lịch sử thay đổi kỹ năng</h2>
                    <button className="modal-close-btn" onClick={onClose}>
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                </div>
                <div className="modal-body">
                    <table className="history-table">
                        <thead>
                            <tr>
                                {/* THAY ĐỔI: Cập nhật các cột */}
                                <th>Phiên bản</th>
                                <th>Người cập nhật</th>
                                <th>Thời gian</th>
                                <th>Mô tả</th>
                                <th>Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Array.isArray(history) && history.length > 0 ? (
                                history.map((entry) => (
                                    // Dùng version hoặc một id duy nhất nếu có làm key
                                    <tr key={entry.version}>
                                        {/* THAY ĐỔI: Hiển thị dữ liệu mới */}
                                        <td>{entry.version}</td>
                                        <td>{entry.updatedBy}</td>
                                        <td>{new Date(entry.updatedAt).toLocaleString("vi-VN")}</td>
                                        <td style={{ whiteSpace: "pre-wrap", minWidth: "200px" }}>{entry.description}</td>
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
                                    {/* THAY ĐỔI: Cập nhật colSpan */}
                                    <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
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