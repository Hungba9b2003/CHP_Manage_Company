// ProjectDetailPage.jsx
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faSave,
  faEdit,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import "../../../Styles/Experience/Experience.css";
import "../../../Styles/Project/ProjectDetails.css";
import "../../../Styles/Admin/Permission.css";
import { AppContext } from "../../../Context/AppContext";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";

// Định nghĩa trạng thái dự án dựa trên enum
const projectStatuses = {
  0: "Chưa bắt đầu",
  1: "Đang tiến hành",
  2: "Đã hoàn thành",
  3: "Đang trì hoãn",
  4: "Chậm tiến độ",
};

// Định nghĩa danh sách nguồn vốn cố định
const FIXED_FUNDING_SOURCES = [
  { value: "Tư nhân", label: "Tư nhân" },
  { value: "Nhà nước", label: "Nhà nước" },
  { value: "Nước ngoài", label: "Nước ngoài" },
];

// Định nghĩa danh sách loại dự án cố định
const FIXED_PROJECT_TYPES = [
  { value: "BIM", label: "BIM" },
  { value: "Cầu - Đường QT", label: "Cầu - Đường QT" },
  { value: "Cầu - Đường VN", label: "Cầu - Đường VN" },
  { value: "Xây dựng - Hạ tầng", label: "Xây dựng - Hạ tầng" },
  { value: "Kiến trúc - Quy hoạch", label: "Kiến trúc - Quy hoạch" },
  { value: "Kinh doanh", label: "Kinh doanh" },
  { value: "Nội bộ", label: "Nội bộ" },
  { value: "Khác", label: "Khác" },
];

const ProjectDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { handleZoomImage, API_BACK, accessToken, userInfor } =
    useContext(AppContext);

  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [projectDirectors, setProjectDirectors] = useState([]); // State mới cho nhiều Giám đốc dự án

  const fetchMembers = async () => {
    try {
      const response = await axios.get(
        `${API_BACK}/projects/${projectId}/permissions`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      const membersList = response.data.data.data[0].permissions || [];
      const userRoleOnProject = membersList.find(
        (member) => member.userId === userInfor.userId
      )?.role;
      setRole(userRoleOnProject);

      // Tìm tất cả người dùng có role 0 và lưu vào state
      const directors = membersList.filter((member) => member.role === "0");
      setProjectDirectors(directors);
    } catch (error) {
      console.error("Error fetching members:", error);
      setRole(null);
      setProjectDirectors([]);
    }
  };

  const formatDateDisplay = (raw) => {
    if (!raw) return "—";
    if (Array.isArray(raw)) {
      const [yyyy, mm, dd] = raw;
      return `${String(dd).padStart(2, "0")}/${String(mm).padStart(
        2,
        "0"
      )}/${yyyy}`;
    }
    if (typeof raw === "string" && raw.includes("-")) {
      const [yyyy, mm, dd] = raw.slice(0, 10).split("-");
      return `${dd}/${mm}/${yyyy}`;
    }
    return "—";
  };

  const formatDateInput = (raw) => {
    if (!raw) return "";
    if (Array.isArray(raw)) {
      const [yyyy, mm, dd] = raw;
      return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(
        2,
        "0"
      )}`;
    }
    if (typeof raw === "string") {
      return raw.slice(0, 10);
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "status") {
      if (parseInt(value) === 2) {
        setForm((prev) => ({
          ...prev,
          status: value,
          completionPercentage: 100,
        }));
      } else {
        setForm((prev) => ({ ...prev, [name]: value }));
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCompletionChange = (e) => {
    let value = parseInt(e.target.value, 10);
    if (isNaN(value) || value < 0) value = 0;
    if (value > 100) value = 100;

    if (value === 100) {
      setForm((prev) => ({ ...prev, completionPercentage: value, status: 2 }));
    } else {
      setForm((prev) => ({ ...prev, completionPercentage: value }));
    }
  };

  const fetchDetail = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        const data = res.data.data;
        setDetail(data);
        setForm({
          ...data,
          departmentId: data.department?.id || "",
          companyId:
            companies.find((c) => c.name === data.companyName)?.id || "",
          status: data.status,
          completionPercentage: data.completionPercentage,
          type: data.type || "",
          fundingSource: data.fundingSource || "",
        });
      } else {
        toast.error(res.data.message || "Không thể tải chi tiết dự án.");
        setDetail(null);
      }
    } catch (err) {
      console.error("Lỗi khi tải chi tiết dự án:", err);
      const errorMessage =
        err?.response?.data?.message ||
        "Lỗi khi tải chi tiết dự án. Vui lòng thử lại.";
      toast.error(errorMessage);
      setDetail(null);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [depRes, compRes] = await Promise.all([
        axios.get(`${API_BACK}/departments`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        axios.get(`${API_BACK}/companies`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      if (depRes.data.success) {
        setDepartments(depRes.data.data.departments || []);
      }

      if (compRes.data.success) {
        const raw = compRes.data.data;
        const list = Array.isArray(raw) ? raw : raw?.companies || [];
        setCompanies(list);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách dropdown:", err);
      const errorMessage =
        err?.response?.data?.message ||
        "Lỗi khi tải danh sách bộ phận và công ty.";
      toast.error(errorMessage);
    }
  };

  const handleSave = async () => {
    try {
      const payload = {
        name: form.name,
        code: detail.code,
        description: form.description,
        type: form.type,
        fundingSource: form.fundingSource,
        investorName: form.investorName,
        linkFolder: form.linkFolder,
        startDate: form.startDate,
        endDate: form.endDate,
        estimatedStartDate: form.estimatedStartDate,
        estimatedEndDate: form.estimatedEndDate,
        warrantyEndDate: form.warrantyEndDate,
        departmentsId: parseInt(form.departmentId),
        companiesId: parseInt(form.companyId),
        projectManagerId:
          projectDirectors.length > 0 ? projectDirectors[0].userId : null, // Cập nhật logic này
        status: parseInt(form.status),
        completionPercentage: parseInt(form.completionPercentage),
      };

      await axios.put(`${API_BACK}/projects/${projectId}`, payload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setEditing(false);
      await fetchDetail();
      toast.success("Cập nhật dự án thành công!");
    } catch (err) {
      console.error("Lỗi khi lưu dự án:", err.response);
      const errorData = err?.response?.data;
      let serverMessage =
        errorData?.message || "Đã xảy ra lỗi không xác định từ máy chủ.";

      if (errorData?.data && typeof errorData.data === "object") {
        const fieldErrors = Object.values(errorData.data);
        if (fieldErrors.length > 0) {
          serverMessage = fieldErrors.join("\n");
        }
      }

      toast.error(`Cập nhật dự án thất bại:\n${serverMessage}`);
    }
  };
  useEffect(() => {
    if (accessToken) {
      fetchDropdowns();
    }
  }, [accessToken]);
  useEffect(() => {
    if (projectId && accessToken && companies.length > 0) {
      fetchDetail();
      fetchMembers();
    }
  }, [projectId, accessToken, companies]);
  const handleBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Đang tải...</p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="project-detail-page-loading">
        <p>Không tìm thấy chi tiết dự án.</p>
        <button
          onClick={handleBack}
          className="back-button"
          style={{ marginTop: "20px" }}
        ></button>
      </div>
    );
  }

  return (
    <div className="project-detail-page-container">
      <div className="project-detail-body">
        <>
          <div className="project-detail-grid">
            {/* HÀNG 1: Tên dự án, Mã dự án, Công ty */}
            <div className="form-group">
              <label className="form-label">Tên dự án:</label>
              {editing ? (
                <input
                  className="form-control"
                  name="name"
                  value={form.name || ""}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">{detail.name || "—"}</p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Mã dự án:</label>
              <p className="form-static">{detail.code || "—"}</p>
            </div>
            <div className="form-group">
              <label className="form-label">Công ty:</label>
              {editing ? (
                <select
                  className="form-control"
                  name="companyId"
                  value={form.companyId || ""}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn công ty --
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="form-static">{detail.companyName || "—"}</p>
              )}
            </div>

            {/* HÀNG 2: Trạng thái, Phần trăm hoàn thành, Tên nhà đầu tư */}
            <div className="form-group">
              <label className="form-label">Trạng thái:</label>
              {editing ? (
                <select
                  className="form-control"
                  name="status"
                  value={form.status || ""}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn trạng thái --
                  </option>
                  {Object.entries(projectStatuses).map(
                    ([code, description]) => (
                      <option key={code} value={code}>
                        {description}
                      </option>
                    )
                  )}
                </select>
              ) : (
                <p className="form-static">
                  {projectStatuses[detail.status] || "—"}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Phần trăm hoàn thành:</label>
              {editing ? (
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <input
                    type="range"
                    min="0"
                    max="100"
                    name="completionPercentage"
                    value={form.completionPercentage || 0}
                    onChange={handleCompletionChange}
                    className="form-control"
                    style={{ flexGrow: 1 }}
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    name="completionPercentage"
                    value={form.completionPercentage || 0}
                    onChange={handleCompletionChange}
                    className="form-control"
                    style={{ width: "60px", textAlign: "center" }}
                  />
                  <span>%</span>
                </div>
              ) : (
                <p className="form-static">
                  {detail.completionPercentage || "0"}%
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Tên nhà đầu tư:</label>
              {editing ? (
                <input
                  className="form-control"
                  name="investorName"
                  value={form.investorName || ""}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">{detail.investorName || "—"}</p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Loại dự án:</label>
              {editing ? (
                <select
                  className="form-control"
                  name="type"
                  value={form.type || ""}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn loại dự án --
                  </option>
                  {FIXED_PROJECT_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="form-static">{detail.type || "—"}</p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Nguồn vốn:</label>
              {editing ? (
                <select
                  className="form-control"
                  name="fundingSource"
                  value={form.fundingSource || ""}
                  onChange={handleChange}
                >
                  <option value="" disabled>
                    -- Chọn nguồn vốn --
                  </option>
                  {FIXED_FUNDING_SOURCES.map((source) => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="form-static">{detail.fundingSource || "—"}</p>
              )}
            </div>

            {/* HÀNG 4: Ngày bắt đầu dự kiến, Ngày kết thúc dự kiến, Ngày kết thúc bảo hành */}
            <div className="form-group">
              <label className="form-label">Ngày bắt đầu dự kiến:</label>
              {editing ? (
                <input
                  type="date"
                  className="form-control"
                  name="estimatedStartDate"
                  value={formatDateInput(form.estimatedStartDate)}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">
                  {formatDateDisplay(detail.estimatedStartDate)}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Ngày kết thúc dự kiến:</label>
              {editing ? (
                <input
                  type="date"
                  className="form-control"
                  name="estimatedEndDate"
                  value={formatDateInput(form.estimatedEndDate)}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">
                  {formatDateDisplay(detail.estimatedEndDate)}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Ngày kết thúc bảo hành:</label>
              {editing ? (
                <input
                  type="date"
                  className="form-control"
                  name="warrantyEndDate"
                  value={formatDateInput(form.warrantyEndDate)}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">
                  {formatDateDisplay(detail.warrantyEndDate)}
                </p>
              )}
            </div>

            {/* HÀNG 5: Ngày bắt đầu thực tế, Ngày kết thúc thực tế, Link thư mục */}
            <div className="form-group">
              <label className="form-label">Ngày bắt đầu thực tế:</label>
              {editing ? (
                <input
                  type="date"
                  className="form-control"
                  name="startDate"
                  value={formatDateInput(form.startDate)}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">
                  {formatDateDisplay(detail.startDate)}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Ngày kết thúc thực tế:</label>
              {editing ? (
                <input
                  type="date"
                  className="form-control"
                  name="endDate"
                  value={formatDateInput(form.endDate)}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">
                  {formatDateDisplay(detail.endDate)}
                </p>
              )}
            </div>

            <div className="form-group-full">
              <label className="form-label">Mô tả:</label>
              {editing ? (
                <textarea
                  className="form-control"
                  name="description"
                  value={form.description || ""}
                  onChange={handleChange}
                />
              ) : (
                <p className="form-static">{detail.description || "—"}</p>
              )}
            </div>

            {/* HÀNG 6: Link thư mục */}
            <div className="form-group">
              <label className="form-label">Link thư mục:</label>
              {editing ? (
                <input
                  className="form-control"
                  name="linkFolder"
                  value={form.linkFolder || ""}
                  onChange={handleChange}
                />
              ) : detail.linkFolder ? (
                <a
                  href={detail.linkFolder}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="form-static link-text"
                >
                  {detail.linkFolder}
                </a>
              ) : (
                <p className="form-static">—</p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Bộ phận phụ trách:</label>
              {editing ? (
                <>
                  <select
                    className="form-control"
                    name="departmentId"
                    value={form.departmentId || ""}
                    onChange={handleChange}
                  >
                    <option value="" disabled>
                      -- Chọn bộ phận --
                    </option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>

                  {(() => {
                    const selectedDept = departments.find(
                      (d) => d.id === parseInt(form.departmentId)
                    );
                    if (selectedDept?.departmentHead) {
                      return (
                        <>
                          <label
                            className="form-label"
                            style={{ marginTop: "6px" }}
                          >
                            Giám đốc bộ phận:
                          </label>
                          <div
                            className="btn-select-department-head selected-user"
                            style={{ marginTop: "4px" }}
                          >
                            <img
                              src={selectedDept.departmentHead.avatarUrl}
                              alt={selectedDept.departmentHead.fullName}
                              className="btn-select-avatar"
                              onClick={() =>
                                handleZoomImage(
                                  selectedDept.departmentHead.avatarUrl
                                )
                              }
                              style={{ cursor: "zoom-in" }}
                            />
                            <span className="btn-select-name">
                              {selectedDept.departmentHead.fullName}
                            </span>
                          </div>
                        </>
                      );
                    }
                    return null;
                  })()}
                </>
              ) : (
                <>
                  <p className="form-static">
                    {detail.department?.name || "—"}
                  </p>
                  {detail.department?.departmentHead && (
                    <>
                      <label
                        className="form-label"
                        style={{ marginTop: "6px" }}
                      >
                        Giám đốc bộ phận:
                      </label>
                      <div
                        className="btn-select-department-head selected-user"
                        style={{ marginTop: "4px" }}
                      >
                        <img
                          src={detail.department.departmentHead.avatarUrl}
                          alt={detail.department.departmentHead.fullName}
                          className="btn-select-avatar"
                          onClick={() =>
                            handleZoomImage(
                              detail.department.departmentHead.avatarUrl
                            )
                          }
                          style={{ cursor: "zoom-in" }}
                        />
                        <span className="btn-select-name">
                          {detail.department.departmentHead.fullName}
                        </span>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Giám đốc dự án:</label>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  marginTop: "8px",
                }}
              >
                {projectDirectors.length > 0 ? (
                  projectDirectors.map((director) => (
                    <div
                      key={director.userId}
                      className="btn-select-department-head selected-user"
                      onClick={() => handleZoomImage(director.avatarUrl)}
                      style={{ cursor: "pointer" }}
                    >
                      <img
                        src={director.avatarUrl}
                        alt={director.userName}
                        className="btn-select-avatar"
                      />
                      <span className="btn-select-name">
                        {director.userName}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="form-static">—</p>
                )}
              </div>
            </div>
          </div>
          {/* Actions buttons only for 'details' tab */}
          <div className="actions">
            {editing ? (
              <>
                <button
                  className="btn btn-danger"
                  onClick={() => setEditing(false)}
                >
                  <FontAwesomeIcon icon={faTimes} />
                  Hủy
                </button>
                <button className="btn btn-primary" onClick={handleSave}>
                  <FontAwesomeIcon icon={faSave} />
                  Lưu
                </button>
              </>
            ) : (
              (role === "1" || role === "0") && (
                <button
                  className="btn btn-primary"
                  onClick={() => setEditing(true)}
                >
                  <FontAwesomeIcon icon={faEdit} />
                  Chỉnh sửa
                </button>
              )
            )}
          </div>
        </>
      </div>
    </div>
  );
};

export default ProjectDetailPage;
