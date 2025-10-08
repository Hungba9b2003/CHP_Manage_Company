// src/Components/Project/ProjectFilter.jsx
import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch, // Vẫn giữ import nếu bạn dùng icon này ở nơi khác
  faFilter,
  faCalendarAlt,
} from "@fortawesome/free-solid-svg-icons";
import "../../Styles/Project/ProjectFilter.css";

const ProjectFilter = ({
  onFilterChange,
  // initialSearchTerm đã không còn cần thiết nếu ô tìm kiếm bị loại bỏ
  initialSortBy = "name",
  initialSortDir = "asc",
  initialStartDate = "",
  initialEndDate = "",
}) => {
  // const [searchTerm, setSearchTerm] = useState(initialSearchTerm); // Bỏ searchTerm state
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [sortDir, setSortDir] = useState(initialSortDir);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [showFilters, setShowFilters] = useState(false);

  // Bỏ các useEffect liên quan đến searchTerm
  // useEffect(() => {
  //   setSearchTerm(initialSearchTerm);
  // }, [initialSearchTerm]);

  useEffect(() => {
    setSortBy(initialSortBy);
  }, [initialSortBy]);

  useEffect(() => {
    setSortDir(initialSortDir);
  }, [initialSortDir]);

  useEffect(() => {
    setStartDate(initialStartDate);
  }, [initialStartDate]);

  useEffect(() => {
    setEndDate(initialEndDate);
  }, [initialEndDate]);


  const handleApplyFilters = () => {
    // Chỉ gọi onFilterChange với các filters mà ProjectFilter quản lý
    onFilterChange({
      // searchTerm: searchTerm, // Bỏ searchTerm khỏi object gửi đi
      sortBy,
      sortDir,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
  };

  // Bỏ hàm handleKeyDownOnSearch
  // const handleKeyDownOnSearch = (e) => {
  //   if (e.key === "Enter") {
  //     handleApplyFilters();
  //   }
  // };

  const handleSortChange = (e) => {
    const [field, direction] = e.target.value.split("-");
    setSortBy(field);
    setSortDir(direction);
    // KHÔNG gọi onFilterChange ở đây. Việc áp dụng sẽ được kích hoạt bởi nút.
  };

  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
  };


  return (
    <div className="project-filter-standalone">
      <div className="filter-controls-top">
        {/* Xóa bỏ div search-input-group */}
        {/*
        <div className="search-input-group">
          <input
            className="search-container_header_input"
            placeholder="Tìm kiếm dự án theo tên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleKeyDownOnSearch}
          />
          <button className="btn-search" onClick={handleApplyFilters}>
            <FontAwesomeIcon icon={faSearch} /> Tìm kiếm
          </button>
        </div>
        */}
        <button
          className="btn-toggle-filters"
          onClick={() => setShowFilters(!showFilters)}
          title="Bộ lọc nâng cao"
          style={{ marginLeft: 'auto' }} // Đẩy nút "Bộ lọc" sang phải nếu cần
        >
          <FontAwesomeIcon icon={faFilter} /> {showFilters ? "Ẩn bộ lọc" : "Bộ lọc"}
        </button>
      </div>

      {showFilters && (
        <div className="advanced-filters">
          <div className="filter-group sort-group">
            <label htmlFor="sortOrder">Sắp xếp theo:</label>
            <select id="sortOrder" value={`${sortBy}-${sortDir}`} onChange={handleSortChange}>
              <option value="name-asc">Tên (A-Z)</option>
              <option value="name-desc">Tên (Z-A)</option>
              <option value="startDate-asc">Ngày bắt đầu (Cũ nhất)</option>
              <option value="startDate-desc">Ngày bắt đầu (Mới nhất)</option>
              <option value="endDate-asc">Ngày kết thúc (Cũ nhất)</option>
              <option value="endDate-desc">Ngày kết thúc (Mới nhất)</option>
            </select>
          </div>

          <div className="filter-group date-range-group">
            <div className="date-inputs-wrapper">
              <div className="date-input-item">
                <label>Từ ngày:</label>
                <div className="date-input-wrapper">
                  <input
                    type="date"
                    value={startDate}
                    onChange={handleStartDateChange}
                  />
                  <FontAwesomeIcon icon={faCalendarAlt} className="calendar-icon" />
                </div>
              </div>
              <div className="date-input-item">
                <label>Đến ngày:</label>
                <div className="date-input-wrapper">
                  <input
                    type="date"
                    value={endDate}
                    onChange={handleEndDateChange}
                  />
                  <FontAwesomeIcon icon={faCalendarAlt} className="calendar-icon" />
                </div>
              </div>
            </div>
          </div>

          <button className="btn-apply-filters" onClick={handleApplyFilters}>
            Áp dụng bộ lọc
          </button>
        </div>
      )}
    </div>
  );
};

export default ProjectFilter;