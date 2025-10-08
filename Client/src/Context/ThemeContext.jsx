import React, { createContext, useState, useEffect } from "react";

// Tạo Context
export const ThemeContext = createContext();

// Tạo Provider
export const ThemeProvider = ({ children }) => {
  // Lấy theme từ localStorage hoặc mặc định là 'light'
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  // Hàm để chuyển đổi theme
  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  // useEffect để cập nhật class trên thẻ <body> và lưu vào localStorage
  useEffect(() => {
    // Xóa class cũ, thêm class mới
    document.body.className = "";
    document.body.classList.add(theme);

    // Lưu lựa chọn vào localStorage
    localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
