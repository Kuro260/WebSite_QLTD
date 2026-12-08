import { useState } from "react";
import "./admin-login.css";

type Props = {
  onLoginSuccess?: (admin: Admin) => void;
  onBackToMain: () => void;
};

type Admin = {
  MaAdmin: number;
  HoTen: string;
  TenTaiKhoan: string;
  VaiTro: string;
};

export default function AdminLogin({ onLoginSuccess, onBackToMain }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        `http://${window.location.hostname}:5000/api/admin/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username,
            password,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Tên đăng nhập hoặc mật khẩu không đúng.");
        return;
      }

      if (!data.sessionToken) {
        setError("Máy chủ không cấp phiên đăng nhập quản trị.");
        return;
      }
      localStorage.setItem("et_admin_session", String(data.sessionToken));

      console.log("✅ Admin đăng nhập thành công:", data.admin);

      // Báo cho App.tsx biết đăng nhập thành công
      if (onLoginSuccess) {
        onLoginSuccess(data.admin);
      }
    } catch (err) {
      console.error("❌ Lỗi gọi API đăng nhập:", err);

      setError("Không thể kết nối tới máy chủ. Hãy kiểm tra Backend Server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al-wrapper">
      {/* Left decorative panel */}
      <div className="al-left">
        <div className="al-left-bg" />

        <div className="al-left-content">
          <div className="al-logo-mark">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c0 0 2 3 6 3s6-3 6-3v-5" />
            </svg>
          </div>

          <h1 className="al-brand">StudentHub</h1>

          <p className="al-brand-sub">Hệ thống quản trị toàn diện</p>

          <div className="al-features">
            {[
              {
                icon: "👥",
                label: "Quản lý tài khoản sinh viên & giảng viên",
              },
              {
                icon: "📚",
                label: "Quản lý môn học & lịch giảng dạy",
              },
              {
                icon: "📊",
                label: "Thống kê & báo cáo toàn hệ thống",
              },
              {
                icon: "⚡",
                label: "Cảnh báo học vụ tự động",
              },
            ].map((f, i) => (
              <div key={i} className="al-feature-row">
                <span className="al-feature-icon">{f.icon}</span>

                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Decorative elements */}
        <div className="al-orb al-orb-1" />
        <div className="al-orb al-orb-2" />
        <div className="al-grid-bg" />
      </div>

      {/* Right — form */}
      <div className="al-right">
        <button className="al-back-btn" onClick={onBackToMain}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          Quay lại trang đăng nhập
        </button>

        <div className="al-form-container">
          <div className="al-form-header">
            <div className="al-shield">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>

            <h2 className="al-form-title">Cổng quản trị viên</h2>

            <p className="al-form-sub">Chỉ dành cho quản trị viên hệ thống</p>
          </div>

          <form className="al-form" onSubmit={handleSubmit}>
            {/* Username */}
            <div className="al-field">
              <label>Tên đăng nhập</label>

              <div className="al-input-wrap">
                <span className="al-input-icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="8" r="4" />

                    <path d="M20 21a8 8 0 1 0-16 0" />
                  </svg>
                </span>

                <input
                  className="al-input"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                  placeholder="admin"
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div className="al-field">
              <label>Mật khẩu</label>

              <div className="al-input-wrap">
                <span className="al-input-icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" />

                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>

                <input
                  className="al-input al-input-pr"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  className="al-eye"
                  onClick={() => setShowPw(!showPw)}
                >
                  {showPw ? (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="al-error">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />

                  <line x1="12" y1="8" x2="12" y2="12" />

                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>

                {error}
              </div>
            )}

            {/* Submit */}
            <button type="submit" className="al-submit" disabled={loading}>
              {loading ? (
                <>
                  <svg
                    className="animate-spin"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  Đang xác thực...
                </>
              ) : (
                <>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  Đăng nhập quản trị
                </>
              )}
            </button>
          </form>
<<<<<<< HEAD
=======
          <button
            type="button"
            className="al-google-btn"
            onClick={() => window.location.assign("https://accounts.google.com/")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Tiếp tục với Google
          </button>
>>>>>>> f9af25c6012f1fd4908719b6c55f23519d1868eb
        </div>
      </div>
    </div>
  );
}
