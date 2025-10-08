// src/Utils/Navbar.js
import React from "react";
import { NavLink } from "react-router-dom";
import "./../../Styles/NavBar.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRotateRight, faSync } from "@fortawesome/free-solid-svg-icons";

export default function Navbar({ menuItems, fetchRequestCounts }) {
  return (
    <div
      className="navbar-container"
      style={{ overflow: "auto", whiteSpace: "nowrap" }}
    >
      <nav className="navbar-content">
        {menuItems.map((item, index) => (
          <button key={index} className="navbar-item">
            {item.onClick && !item.path ? (
              <a
                href="#"
                title={item.label}
                className="navbar-link"
                onClick={(e) => {
                  e.preventDefault();
                  item.onClick();
                }}
              >
                {item.icon ? item.icon : item.label}
                {item.count > 0 && (
                  <span className="notification-badge">
                    {item.count > 9 ? "9+" : item.count}
                  </span>
                )}
              </a>
            ) : (
              <NavLink
                to={item.path || "#"}
                end
                title={item.label}
                className={({ isActive }) =>
                  `navbar-link ${isActive ? "active" : ""}`
                }
              >
                {item.icon ? item.icon : item.label}
                {item.count > 0 && (
                  <span className="notification-badge">
                    {item.count > 9 ? "9+" : item.count}
                  </span>
                )}
              </NavLink>
            )}
          </button>
        ))}

        {/* THÊM NÚT RELOAD CÓ ĐIỀU KIỆN */}
        {fetchRequestCounts && (
          <button
            className="btn-refresh-unread navbar-item"
            style={{
              position: "relative",
              marginLeft: "10px",
              marginTop: "0px",
              color: "#555",
            }}
            onClick={fetchRequestCounts}
            title="Tải lại số yêu cầu đã gửi và đang chờ chưa đọc"
          >
            <FontAwesomeIcon icon={faSync} />
          </button>
        )}
      </nav>
    </div>
  );
}
