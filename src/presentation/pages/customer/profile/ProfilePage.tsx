"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomerLayout } from "@/src/presentation/layouts";
import { useCustomerAuth } from "@/src/presentation/hooks/customer";
import { Breadcrumb } from "@/src/presentation/components/common";
import {
  ChangePasswordTab,
  FavoritesTab,
  ProfileInfoTab,
  ProfileSidebar,
  PurchasedTab,
  type ProfileTab,
} from "@/src/presentation/components/customer/profile";
import { ROUTES } from "@/src/shared/constants";
import { useFavoriteBooks } from "@/src/presentation/hooks/customer/useFavoriteBooks";
import { usePurchasedBooks } from "@/src/presentation/hooks/customer/usePurchasedBooks";

export const CustomerProfilePage: React.FC = () => {
  const router = useRouter();
  const { user, isReady, logout, refreshProfile } = useCustomerAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");
  const customerId = isReady && user?.role === "CUSTOMER" ? user.id : undefined;
  const favorites = useFavoriteBooks(customerId);
  const purchased = usePurchasedBooks(customerId);

  useEffect(() => {
    if (!isReady) return;
    if (!user) {
      router.replace(ROUTES.CUSTOMER.LOGIN_THEN(ROUTES.CUSTOMER.PROFILE));
    }
  }, [isReady, user, router]);

  // Pull the latest profile once when the page opens
  const userId = user?.id;
  useEffect(() => {
    if (userId) refreshProfile();
  }, [userId, refreshProfile]);

  const handleLogout = () => {
    logout();
    router.push(ROUTES.CUSTOMER.LOGIN);
  };

  return (
    <CustomerLayout>
      <div className="space-y-6">
        <Breadcrumb
          items={[
            { label: "Trang chủ", href: ROUTES.CUSTOMER.HOME },
            { label: "Tài khoản cá nhân" },
          ]}
        />

        {user && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <ProfileSidebar
              user={user}
              activeTab={activeTab}
              favoriteCount={
                favorites.hasLoaded ? favorites.items.length : undefined
              }
              purchasedCount={
                purchased.hasLoaded ? purchased.items.length : undefined
              }
              onSelectTab={(tab) => {
                setActiveTab(tab);
                if (tab === "favorites") void favorites.reload();
                if (tab === "purchased") void purchased.reload();
              }}
              onLogout={handleLogout}
            />

            <main className="lg:col-span-8 xl:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
              {activeTab === "profile" && (
                <ProfileInfoTab key={user.id} user={user} />
              )}
              {activeTab === "favorites" && (
                <FavoritesTab
                  state={favorites}
                  onRemove={(id) => {
                    void favorites.remove(id);
                  }}
                  onReload={() => {
                    void favorites.reload();
                  }}
                />
              )}
              {activeTab === "purchased" && (
                <PurchasedTab
                  state={purchased}
                  onReload={() => {
                    void purchased.reload();
                  }}
                />
              )}
              {activeTab === "password" && <ChangePasswordTab />}
            </main>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
};
