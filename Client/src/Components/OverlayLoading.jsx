import React from "react";

import "./../Styles/OverlayLoading.css";

const OverlayLoading = () => {
  return (
    <div className="loading-overlay">
      <div className="spinner"></div>
      <div className="loading-text">Đang tải...</div>
    </div>
  );
};

export default OverlayLoading;
