import React, { useEffect, useState, useContext } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import Cookies from "js-cookie";
import { AppContext } from "../../Context/AppContext"; // Đảm bảo đường dẫn đúng

export default function GoogleCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation(); // Lấy location để truy cập state
  const { API_BACK } = useContext(AppContext);
  const [error, setError] = useState(null);

  // Lấy 'from' từ state nếu có, nếu không thì mặc định là trang chủ
  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    const code = searchParams.get("code");

    if (code) {
      // Gọi API để gửi code lên backend
      axios
        .post(`${API_BACK}/auth/google`, { token: code })
        .then((res) => {
          const { accessToken, refreshToken, expiresIn } = res.data.data;
          Cookies.set("access_token", accessToken, {
            expires: 1,
            secure: true,
          });
          Cookies.set("refresh_token", refreshToken, {
            expires: expiresIn / (24 * 60 * 60),
            secure: true,
          });
          // Đăng nhập thành công, chuyển hướng về trang mong muốn
          navigate(from, { replace: true });
        })
        .catch((err) => {
          // Xử lý lỗi
          const errorMessage =
            err.response?.data?.message || "Xác thực Google thất bại.";
          setError(errorMessage);
          // Có thể chuyển hướng về trang login với thông báo lỗi
          // navigate('/login', { state: { error: errorMessage } });
        });
    } else {
      // Nếu không có code, có thể là lỗi từ Google
      const errorFromGoogle = searchParams.get("error");
      setError(errorFromGoogle || "Không nhận được mã xác thực từ Google.");
    }
  }, [searchParams, navigate, API_BACK, from]);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        flexDirection: "column",
      }}
    >
      {error ? (
        <>
          <h2 style={{ color: "red" }}>Đăng nhập thất bại</h2>
          <p>{error}</p>
          <button onClick={() => navigate("/authentication/login")}>
            Quay lại trang đăng nhập
          </button>
        </>
      ) : (
        <h2>Đang xử lý, vui lòng chờ...</h2>
      )}
    </div>
  );
}
