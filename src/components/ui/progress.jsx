import React from "react";

const Progress = ({ value = 0, className = "" }) => {
  return (
    <div
      className={`relative h-2 w-full overflow-hidden rounded-full bg-gray-300 ${className}`}
    >
      <div
        className="h-full bg-blue-500 transition-all"
        style={{ width: `${value}%` }}
      />
    </div>
  );
};

export default Progress;
