"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/stores/authStore";
import CommunityTabs from "@/components/community/CommunityTabs";
import FeedTab from "@/components/community/FeedTab";
import DiscussionTab from "@/components/community/DiscussionTab";
import ReviewTab from "@/components/community/ReviewTab";
import CatsTab from "@/components/community/CatsTab";
import EmotionsTab from "@/components/community/EmotionsTab";
import SignInModal from "@/components/auth/SignInModal";
import SignUpModal from "@/components/auth/SignUpModal";

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState("feed");
  const [isSignInModalOpen, setIsSignInModalOpen] = useState(false);
  const [isSignUpModalOpen, setIsSignUpModalOpen] = useState(false);
  const router = useRouter();
  const { isAuthenticated, user, logout, initializeAuth } = useAuthStore();

  // Supabase 인증 초기화
  useEffect(() => {
    const unsubscribe = initializeAuth();
    return () => {
      if (unsubscribe && typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [initializeAuth]);

  const handleCreatePost = () => {
    if (!isAuthenticated) {
      setIsSignInModalOpen(true);
      return;
    }
    router.push("/community/create");
  };

  const handleSignOut = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("로그아웃 실패:", error);
    }
  };

  const openSignInModal = () => {
    setIsSignUpModalOpen(false);
    setIsSignInModalOpen(true);
  };

  const openSignUpModal = () => {
    setIsSignInModalOpen(false);
    setIsSignUpModalOpen(true);
  };

  const closeAllModals = () => {
    setIsSignInModalOpen(false);
    setIsSignUpModalOpen(false);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case "feed":
        return <FeedTab onCreatePost={handleCreatePost} />;
      case "discussion":
        return <DiscussionTab onCreatePost={handleCreatePost} />;
      case "review":
        return <ReviewTab onCreatePost={handleCreatePost} />;
      case "cats":
        return isAuthenticated ? (
          <CatsTab />
        ) : (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🐱</div>
            <h3 className="text-xl font-bold mb-2" style={{ color: "#CCFF00" }}>
              로그인이 필요합니다
            </h3>
            <p className="text-gray-400 mb-6">
              고양이 식구들을 만나려면 로그인해주세요.
            </p>
            <button
              onClick={openSignInModal}
              className="px-6 py-3 rounded-lg font-medium hover:shadow-lg 
                         transition-all duration-300"
              style={{
                backgroundColor: "#CCFF00",
                color: "#111111",
                boxShadow: "0 4px 20px rgba(204, 255, 0, 0.3)",
              }}
            >
              로그인하기
            </button>
          </div>
        );
      case "emotions":
        return isAuthenticated ? (
          <EmotionsTab onCreatePost={handleCreatePost} />
        ) : (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">💙</div>
            <h3 className="text-xl font-bold mb-2" style={{ color: "#CCFF00" }}>
              로그인이 필요합니다
            </h3>
            <p className="text-gray-400 mb-6">
              감정 기록을 보려면 로그인해주세요.
            </p>
            <button
              onClick={openSignInModal}
              className="px-6 py-3 rounded-lg font-medium hover:shadow-lg 
                         transition-all duration-300"
              style={{
                backgroundColor: "#CCFF00",
                color: "#111111",
                boxShadow: "0 4px 20px rgba(204, 255, 0, 0.3)",
              }}
            >
              로그인하기
            </button>
          </div>
        );
      default:
        return <FeedTab onCreatePost={handleCreatePost} />;
    }
  };

  return (
    <main
      className="min-h-screen pt-[130px] px-4 lg:px-10"
      style={{ backgroundColor: "#111111" }}
    >
      {/* Header Section */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex justify-between items-center mb-8">
          <div className="text-center flex-1">
            <h1
              className="text-4xl lg:text-6xl font-bold mb-4"
              style={{ color: "#CCFF00" }}
            >
              커뮤니티
            </h1>
            <p
              className="text-lg lg:text-xl opacity-80"
              style={{ color: "#CCFF00" }}
            >
              함께 이야기하고 공유하는 공간
            </p>
          </div>

          {/* Auth Section - Desktop */}
          <div className="hidden lg:block">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-4">
                {/* User Info */}
                <div className="flex items-center gap-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt="프로필"
                      className="w-10 h-10 rounded-full border-2 border-[#CCFF00]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#CCFF00] flex items-center justify-center text-black font-bold">
                      {user.nickname?.charAt(0) ||
                        user.displayName?.charAt(0) ||
                        "U"}
                    </div>
                  )}
                  <div className="text-right">
                    <p className="text-white font-medium text-sm">
                      {user.nickname || user.displayName || "사용자"}
                    </p>
                    <p className="text-gray-400 text-xs">{user.email}</p>
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm"
                >
                  로그아웃
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={openSignInModal}
                  className="px-4 py-2 border border-[#CCFF00] text-[#CCFF00] hover:bg-[#CCFF00] hover:text-black rounded-lg transition-all duration-300 text-sm font-medium"
                >
                  로그인
                </button>
                <button
                  onClick={openSignUpModal}
                  className="px-4 py-2 bg-[#CCFF00] text-black hover:bg-[#b8e600] rounded-lg transition-all duration-300 text-sm font-medium"
                >
                  회원가입
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Auth Section - Mobile */}
        <div className="lg:hidden flex justify-center mb-6">
          {isAuthenticated && user ? (
            <div className="flex flex-col items-center gap-3">
              {/* User Info */}
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="프로필"
                    className="w-12 h-12 rounded-full border-2 border-[#CCFF00]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#CCFF00] flex items-center justify-center text-black font-bold text-lg">
                    {user.nickname?.charAt(0) ||
                      user.displayName?.charAt(0) ||
                      "U"}
                  </div>
                )}
                <div>
                  <p className="text-white font-medium">
                    {user.nickname || user.displayName || "사용자"}
                  </p>
                  <p className="text-gray-400 text-sm">{user.email}</p>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleSignOut}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                로그아웃
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              <button
                onClick={openSignInModal}
                className="px-6 py-2 border border-[#CCFF00] text-[#CCFF00] hover:bg-[#CCFF00] hover:text-black rounded-lg transition-all duration-300 font-medium"
              >
                로그인
              </button>
              <button
                onClick={openSignUpModal}
                className="px-6 py-2 bg-[#CCFF00] text-black hover:bg-[#b8e600] rounded-lg transition-all duration-300 font-medium"
              >
                회원가입
              </button>
            </div>
          )}
        </div>

        {/* Welcome Message for Authenticated Users */}
        {isAuthenticated && user && (
          <div className="text-center mb-6">
            <p className="text-gray-300">
              안녕하세요, {user.nickname || user.displayName || "사용자"}님! 🎬
            </p>
          </div>
        )}
      </div>

      {/* Sub Navigation */}
      <div className="max-w-7xl mx-auto">
        <CommunityTabs activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto mt-8">{renderActiveTab()}</div>

      {/* Floating Action Button */}
      <button
        onClick={handleCreatePost}
        className="fixed bottom-8 right-8 w-16 h-16 rounded-full shadow-lg transition-all duration-300 hover:scale-110 hover:shadow-xl z-50 flex items-center justify-center"
        style={{
          backgroundColor: "#CCFF00",
          color: "#111111",
        }}
        title={isAuthenticated ? "새 글 작성" : "로그인 필요"}
      >
        <svg
          className="w-8 h-8"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
      </button>

      {/* Auth Modals */}
      <SignInModal
        isOpen={isSignInModalOpen}
        onClose={closeAllModals}
        onSwitchToSignUp={openSignUpModal}
      />
      <SignUpModal
        isOpen={isSignUpModalOpen}
        onClose={closeAllModals}
        onSwitchToSignIn={openSignInModal}
      />
    </main>
  );
}
