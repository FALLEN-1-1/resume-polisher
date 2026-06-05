import { useEffect, useState } from "react";

export default function Header() {
  const [usage, setUsage] = useState(0);

  useEffect(() => {
    const u = parseInt(localStorage.getItem("resumeUsage") || "0");
    setUsage(u);
  }, []);

  return (
    <header className="border-b border-gray-200">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
        <span className="font-bold text-xl tracking-tight">ResumePolish</span>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          {usage < 3 && (
            <span className="text-gray-500">
              Free uses left: <strong>{3 - usage}</strong>/3
            </span>
          )}
          {usage >= 3 && (
            <span className="text-amber-600 font-medium">Free limit reached</span>
          )}
        </div>
      </div>
    </header>
  );
}
