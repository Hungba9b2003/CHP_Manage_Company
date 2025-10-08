import React, { useEffect, useState } from "react";
import Select from "react-select";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faCheck } from "@fortawesome/free-solid-svg-icons";
export default function AdvancedSearchModal({
  onSearch,
  onclose,
  advancedSearchParams,
  searchOptionsAll,
  isLoadingOptions,
  projectId, // Nhận projectId từ MultiUserSearch
}) {
  const experienceMarks = [0, 1, 2, 3, 4, 5, 7, 10, 20, 30, 50];

  // Khởi tạo state formData với TẤT CẢ các trường API yêu cầu,
  // và đặt giá trị mặc định là null/rỗng/0/mảng rỗng
  const [formData, setFormData] = useState({
    universityMajor: "", // string, mặc định ""
    certificateMajor: "", // string, mặc định ""
    certificateRank: "", // string, mặc định ""
    projectRole: null, // string (chuyển đổi từ int), mặc định null
    projectType: "", // string, mặc định ""
    constructionLevel: null, // integer, mặc định null (nếu 0 không phải là lựa chọn hợp lệ ban đầu)
    certificateIsActive: null, // boolean, mặc định null
    tagIds: [], // array, mặc định []
    minYearsOfExperience: 0, // integer, mặc định 0
    maxYearsOfExperience: null, // integer, mặc định null (THÊM TRƯỜNG NÀY)
    companyIds: [], // array, mặc định []
    skillIds: [], // array, mặc định []
    projectId: projectId, // string, mặc định projectId từ prop (THÊM TRƯỜNG NÀY)
    page: 0, // integer, mặc định 0
    size: 10, // integer, mặc định 10
    sortBy: "username", // string, mặc định "username"
    sortDir: "asc", // string, mặc định "asc"
  });

  useEffect(() => {
    // Khi advancedSearchParams thay đổi hoặc projectId thay đổi, cập nhật formData
    if (advancedSearchParams || projectId !== undefined) {
      setFormData((prev) => ({
        ...prev,
        // Dùng ?? để đảm bảo giá trị mặc định nếu advancedSearchParams[key] là undefined
        universityMajor: advancedSearchParams.universityMajor ?? "",
        certificateMajor: advancedSearchParams.certificateMajor ?? "",
        certificateRank: advancedSearchParams.certificateRank ?? "",
        projectRole: advancedSearchParams.projectRole ?? null, // Lưu ý: giữ nguyên null nếu không có
        projectType: advancedSearchParams.projectType ?? "",
        constructionLevel: advancedSearchParams.constructionLevel ?? null, // Giữ null
        certificateIsActive: advancedSearchParams.certificateIsActive ?? null,
        tagIds: advancedSearchParams.tagIds ?? [],
        minYearsOfExperience: advancedSearchParams.minYearsOfExperience ?? 0,
        maxYearsOfExperience: advancedSearchParams.maxYearsOfExperience ?? null, // THÊM VÀO ĐÂY
        companyIds: advancedSearchParams.companyIds ?? [],
        skillIds: advancedSearchParams.skillIds ?? [],
        projectId: projectId ?? null, // Cập nhật projectId từ prop
        page: advancedSearchParams.page ?? 0,
        size: advancedSearchParams.size ?? 10,
        sortBy: advancedSearchParams.sortBy ?? "username",
        sortDir: advancedSearchParams.sortDir ?? "asc",
      }));
    }
  }, [advancedSearchParams, projectId]); // Thêm projectId vào dependency array

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSelectChange = (name, selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      // Gán null nếu không có option nào được chọn (isClearable)
      [name]: selectedOption ? selectedOption.value : null,
    }));
  };

  const handleMultiSelectChange = (name, selectedOptions) => {
    setFormData((prev) => ({
      ...prev,
      // Gán mảng rỗng nếu không có option nào được chọn
      [name]: selectedOptions
        ? selectedOptions.map((option) => option.value)
        : [],
    }));
  };

  const handleSelectNumberChange = (name, selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      // Gán null nếu không có option nào được chọn, hoặc số 0 nếu đó là mặc định của bạn
      [name]: selectedOption ? Number(selectedOption.value) : null,
    }));
  };

  const handleSubmit = () => {
    // console.log("Final formData before sending to onSearch:", formData); // Để kiểm tra payload
    onSearch(formData);
  };

  return (
    <div className="">
      <div className="">
        {isLoadingOptions ? (
          <p>Đang tải dữ liệu tìm kiếm...</p>
        ) : (
          <div
            className="modal-body body-advance-search"
            style={{ display: "flex", gap: "20px", padding: "0px 10px 0 10px" }}
          >
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>Chuyên ngành đại học</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allMajors}
                  value={
                    searchOptionsAll.allMajors.find(
                      (o) => o.value === formData.universityMajor
                    ) || null
                  } // Đặt null để Select hiểu là không có giá trị nào được chọn
                  onChange={(option) =>
                    handleSelectChange("universityMajor", option)
                  }
                  isClearable
                  placeholder="Chọn chuyên ngành"
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                />
              </div>

              <div className="form-group">
                <label>Xếp loại</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allRanks}
                  value={
                    searchOptionsAll.allRanks.find(
                      (o) => o.value === formData.certificateRank
                    ) || null
                  }
                  onChange={(option) =>
                    handleSelectChange("certificateRank", option)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn xếp loại"
                />
              </div>
              <div className="form-group">
                <label>Thẻ (Tag)</label>
                <Select
                  isMulti
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allTags.map((tag) => ({
                    label: tag.name,
                    value: tag.id,
                  }))}
                  value={searchOptionsAll.allTags
                    .filter((tag) => formData.tagIds.includes(tag.id))
                    .map((tag) => ({ label: tag.name, value: tag.id }))}
                  onChange={(options) =>
                    handleMultiSelectChange("tagIds", options)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn thẻ"
                />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>Kỹ năng</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  isMulti
                  options={searchOptionsAll.allSkills.map((skill) => ({
                    label: skill.name,
                    value: skill.id,
                  }))}
                  value={searchOptionsAll.allSkills
                    .filter((skill) => formData.skillIds.includes(skill.id))
                    .map((skill) => ({ label: skill.name, value: skill.id }))}
                  onChange={(options) =>
                    handleMultiSelectChange("skillIds", options)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn kỹ năng"
                />
              </div>
              <div className="form-group">
                <label>Tên công ty</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  isMulti
                  options={searchOptionsAll.allCompanies.map((company) => ({
                    label: company.name,
                    value: company.id,
                  }))}
                  value={searchOptionsAll.allCompanies
                    .filter((company) =>
                      formData.companyIds.includes(company.id)
                    )
                    .map((company) => ({
                      label: company.name,
                      value: company.id,
                    }))}
                  onChange={(options) =>
                    handleMultiSelectChange("companyIds", options)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn loại công ty"
                />
              </div>
              <div className="form-group">
                <label>Cấp công trình</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allConstructionLevels}
                  value={
                    searchOptionsAll.allConstructionLevels.find(
                      (o) => o.value === formData.constructionLevel
                    ) || null
                  }
                  onChange={(option) =>
                    handleSelectNumberChange("constructionLevel", option)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn cấp công trình"
                />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>Chuyên ngành chứng chỉ</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allMajors}
                  value={
                    searchOptionsAll.allMajors.find(
                      (o) => o.value === formData.certificateMajor
                    ) || null
                  }
                  onChange={(option) =>
                    handleSelectChange("certificateMajor", option)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn chuyên ngành"
                />
              </div>
              <div className="form-group">
                <label>Dự án (Trong kinh nghiệm)</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allProjectTypes}
                  value={
                    searchOptionsAll.allProjectTypes.find(
                      (o) => o.value === formData.projectType
                    ) || null
                  }
                  onChange={(option) =>
                    handleSelectChange("projectType", option)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn dự án"
                />
              </div>
              <p style={{ marginTop: "8px", fontStyle: "italic" }}>
                <span style={{ color: "red" }}>Lưu ý !: </span>Tìm kiếm nâng cao
                sẽ tìm dựa trên kinh nghiệm làm việc, kinh nghiệm dự án và chứng
                chỉ
              </p>
            </div>
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>Chứng chỉ còn hiệu lực</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={[
                    { label: "Lựa chọn", value: null }, // Vẫn giữ null ở đây
                    { label: "Đã xác minh", value: true },
                    { label: "Chưa xác minh", value: false },
                  ]}
                  value={
                    formData.certificateIsActive === null ||
                    formData.certificateIsActive === undefined
                      ? { label: "Lựa chọn", value: null }
                      : formData.certificateIsActive
                      ? { label: "Đã xác minh", value: true }
                      : { label: "Chưa xác minh", value: false }
                  }
                  onChange={(selectedOption) => {
                    setFormData((prev) => ({
                      ...prev,
                      certificateIsActive: selectedOption?.value ?? null,
                    }));
                  }}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn trạng thái"
                />
              </div>
              <div className="form-group">
                <label>Vai trò dự án</label>
                <Select
                  menuPlacement="auto"
                  menuPosition="fixed"
                  options={searchOptionsAll.allProjectRoles}
                  value={
                    searchOptionsAll.allProjectRoles.find(
                      (o) => o.value === formData.projectRole
                    ) || null
                  }
                  onChange={(option) =>
                    handleSelectChange("projectRole", option)
                  }
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                  }}
                  isClearable
                  placeholder="Chọn vai trò"
                />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="form-group">
                <label>
                  Kinh nghiệm tối thiểu: {formData.minYearsOfExperience ?? 0}{" "}
                  năm
                </label>
                <input
                  type="range"
                  min={0}
                  max={experienceMarks.length - 1}
                  step={1}
                  value={experienceMarks.indexOf(
                    formData.minYearsOfExperience ?? 0
                  )} // Đảm bảo xử lý null/undefined
                  onChange={(e) => {
                    const index = Number(e.target.value);
                    setFormData((prev) => ({
                      ...prev,
                      minYearsOfExperience: experienceMarks[index],
                    }));
                  }}
                />
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  {/* Có thể thêm các nhãn cho range slider */}
                </div>
              </div>

              {/* THÊM TRƯỜNG KINH NGHIỆM TỐI ĐA */}
              <div className="form-group">
                <label>
                  Kinh nghiệm tối đa:{" "}
                  {formData.maxYearsOfExperience ?? "Không giới hạn"} năm
                </label>
                <input
                  type="range"
                  min={0}
                  max={experienceMarks.length - 1}
                  step={1}
                  value={
                    formData.maxYearsOfExperience !== null
                      ? experienceMarks.indexOf(formData.maxYearsOfExperience)
                      : experienceMarks.length - 1
                  }
                  onChange={(e) => {
                    const index = Number(e.target.value);
                    setFormData((prev) => ({
                      ...prev,
                      maxYearsOfExperience: experienceMarks[index],
                    }));
                  }}
                />
              </div>

              {/* TRƯỜNG PROJECT ID (Nếu cần hiển thị hoặc chỉnh sửa) */}
              {/* <div className="form-group">
                <label>Project ID</label>
                <input
                  type="text"
                  name="projectId"
                  value={formData.projectId ?? ""}
                  onChange={handleChange}
                  className="form-control"
                  placeholder="Nhập Project ID"
                />
              </div> */}
            </div>
          </div>
        )}
        <div className="actions" style={{ marginTop: "0px" }}>
          <button
            className="btn btn-danger"
            onClick={() => {
              onclose();
            }}
          >
            <FontAwesomeIcon icon={faXmark} />
            Tắt
          </button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            <FontAwesomeIcon icon={faCheck} />
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
}
