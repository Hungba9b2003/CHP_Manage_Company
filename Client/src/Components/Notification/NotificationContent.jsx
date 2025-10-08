import { Colors } from "chart.js";
import React from "react";
const NotificationContent = ({ content, onProjectClick }) => {
  const parts = content.split(/(\*\*.*?\*\*)/g);

  return (
    <span className="item-text">
      {parts.map((part, index) => {
        // Kiểm tra nếu phần này là phần cần highlight
        if (part.startsWith('**') && part.endsWith('**')) {
          // 1. Loại bỏ hai dấu ** ở đầu và cuối
          let innerText = part.slice(2, -2);

          // 2. Kiểm tra và loại bỏ thêm hai dấu " nếu có
          if (innerText.startsWith('"') && innerText.endsWith('"')) {
            innerText = innerText.slice(1, -1);
          }

          // 3. Render phần text đã được làm sạch với style highlight
          return (
            <span key={index} style={{ fontWeight: "bold" }}>
              {innerText}
            </span>
          );
        }
        return part;
      })}
    </span>
  );
};

export default NotificationContent;
