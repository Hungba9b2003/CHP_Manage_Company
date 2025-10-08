import React, { useState, useContext, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faTrash,
  faEye,
  faCaretRight,
  faCaretDown,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from 'react-toastify';

import { AppContext } from "../../../Context/AppContext";
import "../../../Styles/Project/ProjectSubProjectsTab.css";
import ModalCreateProject from "../ModalCreateProject";

const ProjectNode = ({ project, level, onDelete, onAddSubProject }) => {
  const [isOpen, setIsOpen] = useState(true);
  const navigate = useNavigate();
  const actionMenuRef = useRef(null);

  const hasChildren = project.childProjects && project.childProjects.length > 0;

  useEffect(() => {
    function handleClickOutside(event) {
      // if (
      //   actionMenuRef.current &&
      //   !actionMenuRef.current.contains(event.target)
      // ) {
      //   setIsActionMenuOpen(false);
      // }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [actionMenuRef]);

  const formatDate = (dateArray) => {
    if (!dateArray || !Array.isArray(dateArray) || dateArray.length < 3)
      return "N/A";
    const [year, month, day] = dateArray;
    return `${String(day).padStart(2, "0")}/${String(month).padStart(
      2,
      "0"
    )}/${year}`;
  };

  return (
    <>
      <div className="tree-node">
        <div
          className="node-cell node-name"
          style={{ paddingLeft: `${15 + level * 25}px` }}
        >
          <button
            className="toggle-button"
            onClick={() => setIsOpen(!isOpen)}
            disabled={!hasChildren}
          >
            {hasChildren && (
              <FontAwesomeIcon icon={isOpen ? faCaretDown : faCaretRight} />
            )}
          </button>
          <span>{`Dự án cấp ${level + 1}: ${project.name || "N/A"}`}</span>
        </div>
        <div className="node-cell node-manager">
          {project.projectManager && (
            <div className="manager-info">
              <img
                src={project.projectManager.avatarUrl}
                alt={project.projectManager.fullName}
                className="manager-avatar"
              />
              <span>{project.projectManager.fullName}</span>
            </div>
          )}
          {!project.projectManager && "N/A"}
        </div>
        <div className="node-cell node-start-date">
          {formatDate(project.startDate)}
        </div>

        <div className="node-cell node-actions" /* ref={actionMenuRef} */>
          {" "}
          {/* Bỏ ref nếu không dùng nữa */}
          <button
            title="Thêm dự án con"
            onClick={() => onAddSubProject(project)}
          >
            <FontAwesomeIcon icon={faPlus} />
          </button>
          <button
            title="Xem chi tiết"
            onClick={() => navigate(`/project/overview/${project.id}`)}
          >
            <FontAwesomeIcon icon={faEye} />
          </button>
          <button title="Xóa" onClick={() => onDelete(project.id)}>
            <FontAwesomeIcon icon={faTrash} />
          </button>
        </div>
      </div>

      {isOpen &&
        hasChildren &&
        project.childProjects.map((child) => (
          <ProjectNode
            key={child.id}
            project={child}
            level={level + 1}
            onDelete={onDelete}
            onAddSubProject={onAddSubProject}
          />
        ))}
    </>
  );
};

// ========= COMPONENT CHA: PROJECT SUB-PROJECTS TAB =========
const SubProjects = () => {
  const { projectId } = useParams();
  const { API_BACK, accessToken } = useContext(AppContext);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [parentForNewProject, setParentForNewProject] = useState(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [parentProjectDetail, setParentProjectDetail] = useState(null);
  const [childProjectsState, setChildProjectsState] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchParentProjectAndChildren = async () => {
    if (!projectId || !accessToken) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BACK}/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.data.success) {
        const data = res.data.data;
        setParentProjectDetail(data);
        setChildProjectsState(data.childProjects || []);
      } else {
        toast.error(res.data.message || "Không thể tải dự án con.");
      }
    } catch (err) {
      console.error("Lỗi khi tải dự án cha và dự án con:", err);
      const errorMessage = err?.response?.data?.message || "Lỗi khi tải dự án con. Vui lòng thử lại.";
      toast.error(errorMessage);
      setParentProjectDetail(null);
      setChildProjectsState([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchParentProjectAndChildren();
  }, [projectId, accessToken]);

  const handleDeleteProject = async (projIdToDelete) => {
    if (
      window.confirm(
        "Bạn có chắc chắn muốn xóa dự án này và tất cả các dự án con của nó không? Hành động này không thể hoàn tác."
      )
    ) {
      try {
        await axios.delete(`${API_BACK}/projects/${projIdToDelete}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        toast.success("Xóa dự án thành công!");
        fetchParentProjectAndChildren();
      } catch (err) {
        console.error("Lỗi khi xóa dự án:", err);
        const errorMessage = err?.response?.data?.message || "Xóa dự án thất bại. Vui lòng thử lại.";
        toast.error(errorMessage);
      }
    }
  };

  const handleAddSubProject = (parentProject) => {
    setParentForNewProject(parentProject);
    setIsCreateModalOpen(true);
  };

  const handleOpenCreateModal = () => {
    setParentForNewProject(parentProjectDetail);
    setIsCreateModalOpen(true);
  };

  const handleCreationSuccess = () => {
    setIsCreateModalOpen(false);
    fetchParentProjectAndChildren();
  };

  if (isLoading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Đang tải...</p>
      </div>
    );
  }

  if (!parentProjectDetail) {
    return (
      <div className="sub-projects-container">
        <p>Không tìm thấy dự án hoặc không thể tải dữ liệu dự án con.</p>
      </div>
    );
  }

  return (
    <div className="sub-projects-container">
      <div className="sub-projects-header">
        <h3>
          Dự án con của: {parentProjectDetail.name} 
        </h3>
        <button className="add-project-button" onClick={handleOpenCreateModal}>
          <FontAwesomeIcon icon={faPlus} /> Thêm dự án con
        </button>
      </div>

      <div className="project-tree-list">
        <div className="tree-header">
          <div className="header-cell node-name">Tên dự án</div>
          <div className="header-cell node-manager">Người phụ trách</div>
          <div className="header-cell node-start-date">Ngày bắt đầu</div>
          <div className="header-cell node-actions">Hành động</div>
        </div>
        <div className="tree-body">
          {childProjectsState.length > 0 ? (
            childProjectsState.map((project) => (
              <ProjectNode
                key={project.id}
                project={project}
                level={project.level || 0}
                onDelete={handleDeleteProject}
                onAddSubProject={handleAddSubProject}
              />
            ))
          ) : (
            <div className="empty-message">
              Dự án này không có dự án con nào.
            </div>
          )}
        </div>
      </div>

      {isCreateModalOpen && (
        <ModalCreateProject
          show={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onAddSuccess={handleCreationSuccess}
          parentId={parentForNewProject ? parentForNewProject.id : null}
          parentProjectName={
            parentForNewProject ? parentForNewProject.name : null
          }
          defaultCompanyId={parentForNewProject?.company?.id}
          defaultDepartmentId={parentForNewProject?.department?.id}
        />
      )}
    </div>
  );
};

export default SubProjects;