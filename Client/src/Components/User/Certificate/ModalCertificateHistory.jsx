import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { AppContext } from "../../../Context/AppContext"; // Giả định đường dẫn context của bạn
import {
    faTimes
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { toast } from "react-toastify";
const ChangeDetail = ({ field, oldValue, newValue }) => (
    <li>
        <strong>{field}:</strong>{" "}
        <span style={{ textDecoration: 'line-through', color: '#999' }}>{oldValue || 'trống'}</span>
        <span style={{ color: 'green', margin: '0 8px' }}>→</span>
        <span style={{ fontWeight: 'bold' }}>{newValue || 'trống'}</span>
    </li>
);

// Hàm so sánh và tìm ra sự khác biệt giữa 2 phiên bản
const getChanges = (current, previous) => {
    if (!previous) {
        return <ul><li>Tạo mới chứng chỉ.</li></ul>;
    }

    const changes = [];
    const fieldsToCompare = ['name', 'rank', 'major', 'institution', 'issueDate', 'expiryDate'];

    fieldsToCompare.forEach(field => {
        if (current[field] !== previous[field]) {
            changes.push(
                <ChangeDetail
                    key={field}
                    field={field}
                    oldValue={previous[field]}
                    newValue={current[field]}
                />
            );
        }
    });

    // So sánh tags
    const oldTags = new Set((previous.tags || []).map(t => t.name));
    const newTags = new Set((current.tags || []).map(t => t.name));
    const addedTags = [...newTags].filter(t => !oldTags.has(t));
    const removedTags = [...oldTags].filter(t => !newTags.has(t));

    if (addedTags.length > 0 || removedTags.length > 0) {
        const oldTagString = [...oldTags].join(', ') || 'trống';
        const newTagString = [...newTags].join(', ') || 'trống';
        changes.push(
            <ChangeDetail key="tags" field="Tags" oldValue={oldTagString} newValue={newTagString} />
        );
    }

    // So sánh kỹ năng được xác thực
    const oldSkills = new Set((previous.validatedUserSkills || []).map(s => s.skillName));
    const newSkills = new Set((current.validatedUserSkills || []).map(s => s.skillName));
    const addedSkills = [...newSkills].filter(s => !oldSkills.has(s));
    const removedSkills = [...oldSkills].filter(s => !newSkills.has(s));

    if (addedSkills.length > 0 || removedSkills.length > 0) {
        const oldSkillString = [...oldSkills].join(', ') || 'trống';
        const newSkillString = [...newSkills].join(', ') || 'trống';
        changes.push(
            <ChangeDetail key="skills" field="Kỹ năng xác thực" oldValue={oldSkillString} newValue={newSkillString} />
        );
    }


    return changes.length > 0 ? <ul>{changes}</ul> : <ul><li>Không có thay đổi dữ liệu chính.</li></ul>;
};


export default function CertificateHistory({ certificateId, show, onClose, uid }) {
    const { API_BACK, accessToken } = useContext(AppContext);
    const [history, setHistory] = useState([]);
   
    useEffect(() => {
        if (!certificateId) return;
        if (!show) {
            setHistory([]);
            return;
        }
        const fetchCertificateHistory = async () => {
            try {
                const res = await axios.get(`${API_BACK}/logs/certificates/${certificateId}/history`, {
                    headers: { Authorization: `Bearer ${accessToken}` },
                    params: { certificateId: certificateId }
                });
                if(!res.data.data){
                   setHistory([]);
                   return;
                }

                const sortedData = res.data.data.sort((a, b) => a.version - b.version);
                setHistory(sortedData);
    
            } catch (err) {
                console.error("Error fetching certificate history:", err);
                toast.error("Không thể tải lịch sử chứng chỉ.", err.response?.data?.message || "Lỗi hệ thống");
            }
        };

        fetchCertificateHistory();
    }, [certificateId, API_BACK, accessToken, show]);

    const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString("vi-VN", {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });
    };
    if (!history && show) {
        return (
            <div className="modal-overlay">
                <div className="modal-content" style={{ maxWidth: "500px", width: "90%" }}>
                    <div
                        className="spinner-container"
                    >
                        <button
                            className="modal-close-btn"
                            onClick={() => {
                                setHistory([]);
                                onClose();
                            }}
                        >
                            <FontAwesomeIcon icon={faTimes} />
                        </button>
                        <div className="spinner"></div>
                        <p>Đang tải...</p>
                    </div>
                </div>
            </div>
        );
    }
    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "900px", width: "90%" }}>
                <div className="modal-header-fixed">
                    <button
                        className="modal-close-btn"
                        onClick={onClose}
                        title="Đóng"
                    >
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                    <h2>Lịch sử thay đổi chứng chỉ</h2>
                </div>
                <div className="modal-main-content">

                    <table className="history-table">
                        <thead>
                            <tr>
                                <th style={{ minWidth: '50px', width: "10%", textAlign: 'center' }}>Phiên bản</th>
                                <th style={{ minWidth: '100px' }}>Hành động</th>
                                <th style={{ minWidth: '200px'}}>Chi tiết thay đổi</th>
                                <th style={{ minWidth: '100px' }}>Người thay đổi</th>
                                <th style={{ minWidth: '150px' }}>Thời gian</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.length > 0 ? (
                                history.map((item, index) => {
                                    const previousItem = index > 0 ? history[index - 1] : null;
                                    const action = item.version === 1 ? "Tạo mới" : "Cập nhật";

                                    return (
                                        <tr key={item.version}>
                                            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>{item.version}</td>
                                            <td
                                                style={{
                                                    color: action === "Tạo mới" ? "green" : "#DAA520",
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {action}
                                            </td>
                                            <td className="change-details">
                                                {getChanges(item, previousItem)}
                                            </td>
                                            <td>{item.updatedBy || item.createdBy}</td>
                                            <td>{formatDateTime(item.updatedAt)}</td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="5" className="no-results">
                                        Không có lịch sử cho chứng chỉ này.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
