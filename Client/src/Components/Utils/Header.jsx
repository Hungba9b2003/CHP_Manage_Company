import { Dropdown } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useContext, useRef } from "react";
import { AppContext } from "../../Context/AppContext";
import "./../../Styles/Header.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGear,
  faRightFromBracket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import NotificationPopup from "../Notification/NotificationPopup";
import axios from "axios";
import logo from "./../../../src/assets/logo-Photoroom.png";

import { toast } from "react-toastify";
import ThemeToggleButton from "./ThemeToggleButton";
const Header = () => {
  const { API_BACK, accessToken, userInfor, fetchUnreadNotificationCount, unreadNotificationCount } = useContext(AppContext);
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    fetchUnreadNotificationCount();
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [showLogoutMenu, setShowLogoutMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowLogoutMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleAvatarClick = () => {
    setShowLogoutMenu((prev) => !prev);
  };
  const deleteCookie = (name) => {
    document.cookie = `${name}=; Max-Age=0; path=/;`;
  };
  const logout = () => {
    deleteCookie("access_token");
    deleteCookie("refresh_token");
    window.location.reload();
  };
  useEffect(() => {
    if (!userInfor) setLoading(true);
    else setLoading(false);
  }, [userInfor]);
  const handleNavigateToProfile = () => {
    navigate("/profile/info");
    setShowLogoutMenu(false);
  };
  return (
    <>

      <div className="header-container_header">
        <div className="logo-container_header">
          <img src={logo} alt="Logo" />
        </div>
        <div ref={dropdownRef} className="right_header-container_header">
          {userInfor.roles && userInfor.roles.length > 0 && (
          <NotificationPopup unreadCount={unreadNotificationCount} />
          )}
          {/* <ThemeToggleButton /> */}
          {accessToken && userInfor ? (
            <div className="profile-header" style={{ marginBottom: "0px", position: "relative", paddingBottom: "0px", borderBottom: "none" }} ref={menuRef}>
              <img
                src={userInfor.avatarUrl || "https://via.placeholder.com/40"}
                alt="User Avatar"
                className="user-avatar-header"
                title={`${userInfor.userInfo.firstName} ${userInfor.userInfo.lastName}`}
                onClick={handleAvatarClick}
              />
              {showLogoutMenu && (
                <div
                  className={
                    showLogoutMenu ? "user-menu show" : "user-menu hide"
                  }
                >
                  <button
                    className="user-menu-item"
                    onClick={handleNavigateToProfile}
                  >
                    <FontAwesomeIcon icon={faUser} className="user-menu-icon" />
                    <span>Trang cá nhân</span>
                  </button>
                  {/* Nút đăng xuất */}
                  <button className="user-menu-item" onClick={logout}>
                    <FontAwesomeIcon
                      icon={faRightFromBracket}
                      className="user-menu-icon"
                    />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              className="login_button-container_header"
              onClick={() => navigate("/authentication/login")}
            >
              <button className="login_button">Đăng nhập</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Header;
