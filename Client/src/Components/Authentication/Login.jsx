import React, { useContext, useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppContext } from "../../Context/AppContext";
import { Alert } from "react-bootstrap";
import axios from "axios";
import { toast } from "react-toastify";
// 1. Import hook 'useGoogleLogin'
import { useGoogleLogin } from "@react-oauth/google";
import Cookies from "js-cookie";

// Import CSS và hình ảnh
import "./../../Styles/Authentication/Login.css";

import "@fortawesome/fontawesome-free/css/all.min.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import OverlayLoading from "../OverlayLoading";
import logo from "./../../../src/assets/logo-Photoroom.png";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageS, setMessageS] = useState("");
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const hasCalled = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { API_BACK } = useContext(AppContext);

  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    if (!hasCalled.current) {
      checkRefreshToken();
      hasCalled.current = true;
    }
  }, []);

  const checkRefreshToken = async () => {
    const refreshToken = Cookies.get("refresh_token");
    const accessToken = Cookies.get("access_token");
    if ((!accessToken || accessToken === "undefined") && refreshToken) {
      setLoading(true);
      try {
        const res = await axios.post(`${API_BACK}/auth/refresh`, {
          refreshToken: refreshToken,
        });
        handleLoginSuccess(res.data.data);
        // toast.success("Đăng nhập thành công!");
      } catch (error) {
        Cookies.remove("access_token");
        Cookies.remove("refresh_token");
        console.error("Refresh token failed:", error);
        setLoading(false);
      }
    } else {
      // Thêm đoạn này để tắt loading nếu không có refresh token
      setLoading(false);
    }
  };
  
  const login = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const res = await axios.post(`${API_BACK}/auth/login`, {
        username,
        password,
      });
      handleLoginSuccess(res.data.data);
      toast.success("Đăng nhập thành công!");
    } catch (error) {
      handleLoginError(error.response?.data?.message || "Lỗi không xác định");
      toast.error(error.response?.data?.message || "Lỗi không xác định");
    }
    setLoading(false);
  };

  // Hàm này sẽ được gọi bởi hook 'useGoogleLogin' khi thành công
  // Luồng 'auth-code' trả về một object chứa 'code'
  const handleGoogleAuthSuccess = async (codeResponse) => {
    setLoading(true);
    setMessage("");
    const code = codeResponse.code;
    try {
      const res = await axios.post(
        `${API_BACK}/auth/google`,
        {
          code: code,
          redirectUri: window.location.origin, // Thay đổi URL này nếu cần
        },
        { headers: { "Content-Type": "application/json" } }
      );
      handleLoginSuccess(res.data.data);
      toast.success("Đăng nhập thành công!");
    } catch (error) {
      console.error("Login failed with Google:", error);
      handleLoginError(error.response?.data?.message || "Lỗi không xác định");
      toast.error(error.response?.data?.message || "Lỗi không xác định");
    }
    setLoading(false);
  };

  const handleLoginSuccess = (data) => {
    const { accessToken, refreshToken, expireIn } = data; // accessToken hết hạn sau 10 giây (dùng để test)
    const expirationDate = new Date(expireIn);
    Cookies.set("access_token", accessToken, {
      expires: expirationDate,
      secure: true,
    }); // refreshToken hết hạn tại thời điểm expiresIn // Cách đáng tin cậy nhất để xử lý: tạo một đối tượng Date mới

    Cookies.set("refresh_token", refreshToken, {
      expires: 14,
      secure: true,
    });
    setTimeout(() => navigate(from, { replace: true }), 1000);
  };
  // Hàm chung để xử lý lỗi
  const handleLoginError = (error) => {
    setMessage(
      error.response?.data?.message || "Thao tác thất bại, vui lòng thử lại."
    );
  };

  // 2. Sử dụng hook useGoogleLogin với luồng 'auth-code'
  const loginWithGoogle = useGoogleLogin({
    flow: "auth-code", // Yêu cầu authorization_code
    onSuccess: handleGoogleAuthSuccess,
    onError: () =>
      handleLoginError({
        response: { data: { message: "Đăng nhập Google thất bại." } },
      }),
  });

  return (
    <div className="login-container">
      <div className="login-content">
        <div className="login-image-container">
          <img className="logo-image" src={logo} alt="Logo" />
        </div>
        <div className="login-header">Đăng nhập để tiếp tục</div>
        <form className="login-form" onSubmit={login}>
          <div className="email-input-container">
            <label className="email-label">Tên đăng nhập</label>
            <input
              type="text"
              placeholder="Nhập tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="email-input"
              required
            />
          </div>
          <div
            className="password-input-container"
            style={{ position: "relative" }}
          >
            <label className="password-label">Mật khẩu</label>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="**********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="password-input"
              required
            />
            <FontAwesomeIcon
              className="password-toggle-icon"
              icon={showPassword ? faEyeSlash : faEye}
              onClick={() => setShowPassword(!showPassword)}
            />
          </div>

          {message && (
            <Alert variant="danger" className="mt-3">
              {message}
            </Alert>
          )}
          {showSuccessAlert && (
            <Alert variant="success" className="mt-3">
              {messageS}
            </Alert>
          )}
          {loading && <OverlayLoading />}
          <button type="submit" className="submit-button" disabled={loading}>
            Đăng nhập
          </button>
          <div className="separator">
            <span>HOẶC</span>
          </div>

          <button
            type="button"
            className="google-login-button"
            onClick={() => loginWithGoogle()}
            disabled={loading}
          >
            <img src="https://www.google.com/favicon.ico" alt="Google icon" />
            <span>Đăng nhập với Google</span>
          </button>
        </form>
      </div>
    </div>
  );
}
