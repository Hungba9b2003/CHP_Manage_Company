import React, { useContext } from "react";
import { ThemeContext } from "../../Context/ThemeContext"; // Điều chỉnh đường dẫn nếu cần
import { FaSun, FaMoon } from "react-icons/fa";

const ThemeToggleButton = () => {
  // Lấy theme và hàm toggleTheme từ ThemeContext
  const { theme, toggleTheme } = useContext(ThemeContext);

  return (
    <button
      className="theme-toggle-button"
      onClick={toggleTheme}
      title="Chuyển đổi theme"
    >
      {theme === "light" ? <FaMoon /> : <FaSun />}
    </button>
  );
};

export default ThemeToggleButton;
