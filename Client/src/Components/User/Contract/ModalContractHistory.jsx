import React, { useEffect, useState } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import "./../../../Styles/Experience/Experience.css";

const ModalContractHistory = ({ id, show, onClose, API_BACK, accessToken }) => {
    const [history, setHistory] = useState([]);

    useEffect(() => {
        if (show && id) fetchHistory();
    }, [show, id]);

    const fetchHistory = async () => {
        try {
            const res = await axios.get(`${API_BACK}/logs/contracts/${id}`, {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });
            if (res.data.success && res.data.data) {
                setHistory(res.data.data);
            } else {
                setHistory([]);
            }
        } catch (err) {
            console.error("Lỗi khi lấy lịch sử hợp đồng:", err);
        }
    };

    if (!show) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "900px", width: "95%" }}>
                <div className="modal-header">
                    <h2 style={{ margin: 0 }}>Lịch sử thay đổi hợp đồng</h2>
                    <button className="modal-close-btn" onClick={onClose}>
                        <FontAwesomeIcon icon={faTimes} />
                    </button>
                </div>
                <div className="modal-body">
                    <table className="history-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Người cập nhật</th>
                                <th>Thời gian</th>
                                <th>Loại hợp đồng</th>
                                <th>Tên hợp đồng</th>
                                <th>Ghi chú</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Array.isArray(history) && history.length > 0 ? (
                                history.map((entry, idx) => (
                                    <tr key={idx}>
                                        <td>{idx + 1}</td>
                                        <td>{entry.updatedBy}</td>
                                        <td>{new Date(entry.updatedAt).toLocaleString()}</td>
                                        <td>{entry.contractType}</td>
                                        <td>{entry.contractName}</td>
                                        <td>{entry.note}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: "center" }}>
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

export default ModalContractHistory;
