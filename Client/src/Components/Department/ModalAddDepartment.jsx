import React, { useState, useEffect } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTimes } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import { createPortal } from "react-dom";
const ModalAddDepartment = ({
  openModalSelectedDepartmentHead,
  show,
  onClose,
  onSuccess,
  API_BACK,
  accessToken,
  selectedDepartmentHead,
  setSelectedDepartmentHead,
  handleZoomImage,
}) => {
  const [formData, setFormData] = useState({
    departmentCode: "",
    name: "",
    description: "",
    establishedDate: new Date().toISOString().split("T")[0],
    departmentHeadId: 0,
  });

  useEffect(() => {
    if (selectedDepartmentHead) {
      setFormData((prev) => ({
        ...prev,
        departmentHeadId: selectedDepartmentHead.userId,
      }));
    }
  }, [selectedDepartmentHead]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      formData?.departmentCode?.length > 255 ||
      formData?.name?.length > 255 ||
      formData?.description?.length > 255
    ) {
      toast.error(
        "Mã Bộ phận, Tên Bộ phận và mô tả không được vượt quá 255 ký tự."
      );
      return;
    }
    if (!selectedDepartmentHead) {
      setErrorMsg("Vui lòng chọn Giám đốc bộ phận.");
      toast.error("Vui lòng chọn Giám đốc bộ phận.");
      return;
    }
    const confirm = window.confirm(
      "Bạn có chắc chắn muốn tạo Bộ phận này không?"
    );
    if (!confirm) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await axios.post(`${API_BACK}/departments`, formData, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (res.data.success) {
        setSuccessMsg("Tạo Bộ phận thành công!");
        toast.success("Tạo Bộ phận thành công!");
        onSuccess(); // refetch danh sách
        onClose(); // đóng modal
      } else {
        setErrorMsg("Tạo Bộ phận thất bại.");
        toast.error("Tạo Bộ phận thất bại.");
      }
    } catch (error) {
      console.error("Lỗi khi gọi API:", error);
      const apiError = error.response?.data;
      let errorMessage = apiError?.message || "Có lỗi xảy ra khi gọi API.";

      // Kiểm tra và lấy thông báo lỗi chi tiết từ trường 'data'
      if (apiError?.data && typeof apiError.data === "object") {
        const detailedError = Object.values(apiError.data).join(", ");
        if (detailedError) {
          errorMessage += `: ${detailedError}`; // Kết hợp message và data
        }
      }

      toast.error(errorMessage);
    } finally {
      setSelectedDepartmentHead(null);
      setSubmitting(false);
    }
  };

  if (!show) return null;

  return createPortal(
    <>
      <div className="modal-department-overlay" style={{ zIndex: 1002 }}>
        <div className="modal-department-content">
          <button
            className="modal-close-btn"
            onClick={() => {
              onClose();
            }}
            title="Đóng"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
          <h2 style={{ marginTop: "10px" }}>Tạo mới Bộ phận</h2>
          <form onSubmit={handleSubmit} className="modal-department-form">
            <label htmlFor="departmentCode">Mã Bộ phận</label>
            <input
              type="text"
              id="departmentCode"
              name="departmentCode"
              placeholder="Mã Bộ phận"
              value={formData.departmentCode}
              onChange={handleChange}
              required
            />

            <label htmlFor="name">Tên Bộ phận</label>
            <input
              type="text"
              id="name"
              name="name"
              placeholder="Tên Bộ phận"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <label htmlFor="departmentHeadId">Giám đốc bộ phận</label>
            <br></br>
            <button
              className={`btn-select-department-head ${
                selectedDepartmentHead ? "selected-user" : ""
              }`}
              onClick={(e) => {
                e.preventDefault();
                openModalSelectedDepartmentHead();
              }}
            >
              {selectedDepartmentHead ? (
                <>
                  <img
                    src={selectedDepartmentHead.avatarUrl}
                    alt={selectedDepartmentHead.fullName}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleZoomImage(selectedDepartmentHead.avatarUrl);
                    }}
                    style={{ cursor: "zoom-in" }}
                    className="btn-select-avatar"
                  />

                  <span className="btn-select-name">
                    {selectedDepartmentHead.fullName}
                  </span>
                </>
              ) : (
                "Chọn giám đốc bộ phận"
              )}
            </button>
            <br></br>

            <label htmlFor="description">Mô tả</label>
            <textarea
              id="description"
              name="description"
              placeholder="Mô tả"
              value={formData.description}
              onChange={handleChange}
              rows={4} // số dòng hiển thị mặc định
              className="description-textarea"
            />

            <label htmlFor="establishedDate">Ngày thành lập</label>
            <input
              type="date"
              id="establishedDate"
              name="establishedDate"
              value={formData.establishedDate}
              onChange={handleChange}
              required
            />

            <div className="modal-department-actions-create">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                <FontAwesomeIcon icon={faPlus} style={{ marginRight: "5px" }} />
                {submitting ? "Đang tạo..." : "Tạo"}
              </button>
            </div>

            {errorMsg && <p className="error-department-msg">{errorMsg}</p>}
            {successMsg && (
              <p className="success-department-msg">{successMsg}</p>
            )}
          </form>
        </div>
      </div>
    </>,
    document.getElementById("modal-root")
  );
};

export default ModalAddDepartment;
