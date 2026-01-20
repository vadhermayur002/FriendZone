import { createContext, useEffect, useState } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /* ================= LOAD USER ON REFRESH ================= */
  useEffect(() => {
    try {
      const token = sessionStorage.getItem("token");
      const mongoId = sessionStorage.getItem("mongoId");
      const userId = sessionStorage.getItem("userId");
      const fullName = sessionStorage.getItem("fullName");
      const profilePic = sessionStorage.getItem("profilePic");

      if (token && mongoId) {
        setUser({
          token,
          mongoId,
          userId,
          fullName,
          profilePic
        });
      }
    } catch (err) {
      console.error("Auth load error", err);
      sessionStorage.clear();
    } finally {
      setLoading(false);
    }
  }, []);

  /* ================= LOGIN ================= */
  const login = (
    token,
    mongoId,
    userId,
    fullName,
    profilePic = ""
  ) => {
    const u = {
      token,
      mongoId,
      userId,
      fullName,
      profilePic
    };

    sessionStorage.setItem("token", token);
    sessionStorage.setItem("mongoId", mongoId);
    sessionStorage.setItem("userId", userId);
    sessionStorage.setItem("fullName", fullName);
    sessionStorage.setItem("profilePic", profilePic);

    setUser(u);
  };

  /* ================= UPDATE PROFILE PIC ================= */
  const updateProfilePic = (profilePic) => {
    if (!user) return;

    const updatedUser = {
      ...user,
      profilePic
    };

    sessionStorage.setItem("profilePic", profilePic);
    setUser(updatedUser);
  };

  /* ================= LOGOUT ================= */
  const logout = () => {
    sessionStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateProfilePic // 🔥 IMPORTANT
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
