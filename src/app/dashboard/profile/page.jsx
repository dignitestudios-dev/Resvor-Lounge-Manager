"use client";
import { useState } from "react";
import React from "react";
import Image from "next/image";
import EditProfileModal from "@/components/profile/EditProfileModal";
import SuccessModal from "@/components/settings/modals/SuccessModal";
import Edit from "@/components/icons/Edit";
import Delete from "@/components/icons/sidebar/Delete";
import EditFloorPlanModal from "@/components/profile/EditFloorPlanModal";
import CreateLoungeModal from "@/components/lounge-components/CreateLoungeModal";
import LoungeGallerySection from "@/components/profile/LoungeGallerySection";
import { useQueryClient } from "@tanstack/react-query";
import { useGetActiveLounge, useGetLounges } from "@/lib/hooks/queries/useLounges";
import { useAuthMe } from "@/lib/hooks/queries/useQueries";
import { useUpdateLounge } from "@/lib/hooks/mutations/LoungeMutations";
import PageLoader from "@/components/common/PageLoader";
import { ErrorToast } from "@/components/ui/toaster";
import {
  LOCATION_SELECTION_ERROR,
  hasValidCoordinates,
} from "@/lib/utils/locationValidation";

const Profile = () => {
  const queryClient = useQueryClient();
  const { data: activeLounge, isLoading } = useGetActiveLounge();
  const { data: authMe } = useAuthMe();
  const { data: lounges = [] } = useGetLounges();


  const updateLoungeMutation = useUpdateLounge();
  const [openEditProfile, setOpenEditProfile] = useState(false);
  const [openEditFloorPlan, setOpenEditFloorPlan] = useState(false);
  const [addLocation, setAddLocation] = useState(false);
  const [editingFloorPlan, setEditingFloorPlan] = useState(false);


  const [openSuccess, setOpenSuccess] = useState(false);
  const onOpenEditFloorPlan = () => {
    setOpenEditFloorPlan(true);
    setEditingFloorPlan(true);
  };

  if (isLoading) {
    return <PageLoader />;
  }

  const formattedRole = activeLounge?.role === "lounge_manager"
    ? "Lounge Manager"
    : activeLounge?.role === "promoter"
      ? "Promoter"
      : activeLounge?.role || "Lounge Manager";

  const totalTablesCount = (activeLounge?.floorPlan?.regularTables || 0) + (activeLounge?.floorPlan?.vipTables || 0);

  return (
    <div className="w-full bg-gray-50 p-6 space-y-6 overflow-auto">
      {/* Business Details */}
      <div className="grid grid-cols-2 gap-2">

        <div className="flex flex-col gap-3">
          {/* User Profile Card */}
          <section className="bg-white rounded-xl shadow-sm p-6 h-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">User Profile</h2>
            </div>

            <div className="flex justify-center items-center gap-4 mb-4">
              <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-xl font-bold text-gray-600 uppercase shrink-0">
                {authMe?.user?.firstName?.[0] || "U"}{authMe?.user?.lastName?.[0] || ""}
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">First Name</p>
                <p className="text-sm font-medium">{authMe?.user?.firstName || ""}</p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Last Name</p>
                <p className="text-sm font-medium">{authMe?.user?.lastName || ""}</p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Phone Number</p>
                <p className="text-sm font-medium">{authMe?.user?.phoneNumber || "—"}</p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium">{authMe?.user?.email || "—"}</p>
              </div>
            </div>
          </section>
        </div>

        <section className="bg-white rounded-xl shadow-sm p-6">

          <div className="flex justify-end items-center gap-4 mb-3">
            {lounges.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new Event("openSelectLoungeModal"));
                  }
                }}
                className="text-[#010067] font-semibold text-sm hover:underline cursor-pointer"
              >
                Manage My Lounges ({lounges.length})
              </button>
            )}
            <button
              onClick={() => setAddLocation(true)}
              className="text-black underline cursor-pointer font-medium hover:underline text-sm"
            >
              Add New Lounge
            </button>
          </div>
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Lounge Details</h2>
              <button
                onClick={() => setOpenEditProfile(true)}
                className="cursor-pointer"
              >
                <Edit />
              </button>
            </div>

            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full overflow-hidden relative border border-gray-200">
                <Image
                  src={activeLounge?.logo?.location || "/images/lounge.jfif"}
                  alt="Business"
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{activeLounge?.name || "Lounge Name"}</h3>
                <p className="text-gray-500 text-sm">{formattedRole}</p>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Business Email Address</p>
                <p className="text-sm font-medium">{activeLounge?.businessEmail || "designer@gmail.com"}</p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Business Phone Number</p>
                <p className="text-sm font-medium">{activeLounge?.businessPhone || "+1 856 558 0215"}</p>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-2 mt-2">
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">Operating Hours</p>
                <p className="text-sm font-medium">
                  {activeLounge?.operatingHours?.open && activeLounge?.operatingHours?.close
                    ? `${activeLounge.operatingHours.open} - ${activeLounge.operatingHours.close}`
                    : "08:00 AM - 10:00 PM"}
                </p>
              </div>
              <div className="bg-gray-100 rounded-md p-3 col-span-6">
                <p className="text-xs text-gray-500">
                  Highlight Specialization
                </p>
                <p className="text-sm font-medium break-all">{activeLounge?.specialization || "Lorem Ipsum dollar"}</p>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-2 mt-2">
              <div className="bg-gray-100 rounded-md p-3 col-span-12">
                <p className="text-xs text-gray-500">Business Location</p>
                <p className="text-sm font-medium">
                  {activeLounge?.location?.address || "456 Maple Street, Anytown, NY 12345"}
                </p>
              </div>
            </div>
          </div>

        </section>

      </div>

      <>
        <section className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold ">Floor Plan</h2>
            <button onClick={onOpenEditFloorPlan} className="cursor-pointer">
              <Edit />
            </button>
          </div>
          <div className="w-full overflow-hidden rounded-md mb-4">
            <Image
              src={activeLounge?.floorPlan?.image?.location || "/images/lounge.jfif"}
              alt="Floor Plan"
              width={800}
              height={400}
              className="object-contain mx-auto max-h-[350px]"
            />
          </div>

          <div>
            <p className="font-semibold text-sm">Floor Plan Booking</p>
            <p className="text-sm text-gray-600">
              Total Tables: {totalTablesCount} Tables
            </p>
            <p className="text-sm text-gray-600 mb-2">
              Total VIP Tables: {activeLounge?.floorPlan?.vipTables || 0} Tables
            </p>

            <p className="font-semibold text-sm mb-2">Available Tables</p>
            <div className="flex gap-2">
              <button className="border border-green-500 text-green-600 px-3 py-1 rounded-full text-sm">
                {activeLounge?.floorPlan?.regularTables || 0} Normal Tables
              </button>
              <button className="border border-green-500 text-green-600 px-3 py-1 rounded-full text-sm">
                {activeLounge?.floorPlan?.vipTables || 0} VIP Tables
              </button>
            </div>
          </div>
        </section>
        <LoungeGallerySection activeLounge={activeLounge} />
      </>

      <CreateLoungeModal
        open={addLocation}
        setOpen={setAddLocation}
        handleNext={() => {
          setAddLocation(false);
          queryClient.invalidateQueries({ queryKey: ["lounges-list"] });
        }}
      />

      <EditFloorPlanModal
        open={openEditFloorPlan}
        setOpen={setOpenEditFloorPlan}
        isEdit={editingFloorPlan}
        onEditChange={setEditingFloorPlan}
        lounge={activeLounge}
        isLoading={updateLoungeMutation.isPending}
        onSave={(data) => {
          const payload = {};
          if (data.floorPlanFile) {
            payload.floorPlan = data.floorPlanFile;
          }
          if (data.regularTables !== "" && Number(data.regularTables) !== Number(activeLounge?.floorPlan?.regularTables)) {
            payload.regularTables = Number(data.regularTables);
          }
          if (data.vipTables !== "" && Number(data.vipTables) !== Number(activeLounge?.floorPlan?.vipTables)) {
            payload.vipTables = Number(data.vipTables);
          }

          if (Object.keys(payload).length > 0) {
            updateLoungeMutation.mutate(payload, {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ["active-lounge"] });
                setEditingFloorPlan(false);
                setOpenEditFloorPlan(false);
                setOpenSuccess(true);
              },
              onError: (error) => {
                ErrorToast(error.response?.data?.message || "Failed to update floor plan. Please try again.");
              }
            });
          } else {
            setEditingFloorPlan(false);
            setOpenEditFloorPlan(false);
          }
        }}
      />

      <EditProfileModal
        open={openEditProfile}
        setOpen={setOpenEditProfile}
        lounge={activeLounge}
        isLoading={updateLoungeMutation.isPending}
        onSave={(data) => {
          const payload = {};
          if (data.loungeName !== activeLounge?.name) {
            payload.name = data.loungeName;
          }
          const currentHours = activeLounge?.operatingHours
            ? `${activeLounge.operatingHours.open} - ${activeLounge.operatingHours.close}`
            : "";
          if (data.operatingHours !== currentHours) {
            payload.operatingHours = data.operatingHours;
          }
          if (data.specialization !== activeLounge?.specialization) {
            payload.specialization = data.specialization;
          }
          if (
            data.businessLocation !== activeLounge?.location?.address ||
            hasValidCoordinates(data.businessCoordinates)
          ) {
            if (!hasValidCoordinates(data.businessCoordinates)) {
              ErrorToast(LOCATION_SELECTION_ERROR);
              return;
            }
            payload.location = data.businessLocation;
            payload.coordinates = data.businessCoordinates;
          }
          if (data.logoFile) {
            payload.userImage = data.logoFile;
          }

          if (Object.keys(payload).length > 0) {
            updateLoungeMutation.mutate(payload, {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ["active-lounge"] });
                setOpenEditProfile(false);
                setOpenSuccess(true);
              },
              onError: (error) => {
                ErrorToast(error.response?.data?.message || "Failed to update profile. Please try again.");
              }
            });
          } else {
            setOpenEditProfile(false);
          }
        }}
      />

      <SuccessModal
        open={openSuccess}
        setOpen={setOpenSuccess}
        title="Profile Updated!"
        message="Your profile has been updated successfully."
      />
    </div>
  );
};

export default Profile;
