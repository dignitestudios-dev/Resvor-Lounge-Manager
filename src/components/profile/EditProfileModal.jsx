"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useFormik } from "formik";
import { editProfileSchema } from "@/lib/schema/profile/editProfileSchema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import TimeRangeInput from "../auth/TimeRangeInput";
import { Loader2 } from "lucide-react";
import ImageCropperModal from "@/components/common/ImageCropperModal";
import { validateProfileImage } from "@/lib/utils/cropImage";
import GooglePlacesAddressInput from "@/components/common/GooglePlacesAddressInput";
import {
  getLoungeLocationSelectionError,
  hasValidCoordinates,
} from "@/lib/utils/locationValidation";

const convert12hTo24h = (time12h) => {
  if (!time12h) return "";
  const [time, modifier] = time12h.split(" ");
  let [hours, minutes] = time.split(":");
  if (hours === "12") {
    hours = "00";
  }
  if (modifier === "PM") {
    hours = parseInt(hours, 10) + 12;
  }
  return `${String(hours).padStart(2, "0")}:${minutes}`;
};

const convert24hTo12h = (time24h) => {
  if (!time24h) return "";
  let [hours, minutes] = time24h.split(":");
  hours = parseInt(hours, 10);
  const modifier = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${modifier}`;
};

const EditProfileModal = ({
  open,
  setOpen,
  lounge,
  isLoading,
  onSave = () => console.log("save profile (parent)"),
}) => {
  const [loungeImage, setLoungeImage] = useState(lounge?.logo?.location || "/images/lounge.jfif");
  const [businessEmail, setBusinessEmail] = useState(lounge?.businessEmail || "");
  const [businessPhone, setBusinessPhone] = useState(lounge?.businessPhone || "");
  const [businessCoordinates, setBusinessCoordinatesState] = useState({
    lat: null,
    lng: null,
  });
  const businessCoordinatesRef = useRef({ lat: null, lng: null });
  const setBusinessCoordinates = useCallback((coordinates) => {
    businessCoordinatesRef.current = coordinates;
    setBusinessCoordinatesState(coordinates);
  }, []);
  // Image Cropping Modal State
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [selectedCropFile, setSelectedCropFile] = useState(null);

  const formik = useFormik({
    initialValues: {
      loungeName: lounge?.name || "",
      openingTime: lounge?.operatingHours?.open ? convert12hTo24h(lounge.operatingHours.open) : "",
      closingTime: lounge?.operatingHours?.close ? convert12hTo24h(lounge.operatingHours.close) : "",
      specialization: lounge?.specialization || "",
      businessLocation: lounge?.location?.address || "",
      businessLocation2: "",
      logoFile: null,
    },
    validationSchema: editProfileSchema,
    validate: (values) => {
      const locationError = getLoungeLocationSelectionError({
        value: values.businessLocation,
        coordinates: businessCoordinatesRef.current,
        initialAddress: lounge?.location?.address || "",
      });
      return locationError ? { businessLocation: locationError } : {};
    },
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: (values) => {
      const locationError = getLoungeLocationSelectionError({
        value: values.businessLocation,
        coordinates: businessCoordinatesRef.current,
        initialAddress: lounge?.location?.address || "",
      });
      if (locationError) {
        setFieldTouched("businessLocation", true, false);
        setFieldError("businessLocation", locationError);
        return;
      }

      console.log("Business Coordinates:", businessCoordinatesRef.current);

      const open12h = convert24hTo12h(values.openingTime);
      const close12h = convert24hTo12h(values.closingTime);
      const formattedHours = open12h && close12h ? `${open12h} - ${close12h}` : "";

      onSave({
        loungeName: values.loungeName,
        operatingHours: formattedHours,
        specialization: values.specialization,
        businessLocation: values.businessLocation,
        businessLocation2: values.businessLocation2,
        businessCoordinates: businessCoordinatesRef.current,
        logoFile: values.logoFile,
      });
    },
  });

  const {
    values,
    handleBlur,
    handleChange,
    handleSubmit,
    errors,
    touched,
    setFieldValue,
    setFieldTouched,
    setFieldError,
  } = formik;

  useEffect(() => {
    if (lounge && open) {
      setBusinessCoordinates({ lat: null, lng: null });
      formik.setValues({
        loungeName: lounge.name || "",
        openingTime: lounge.operatingHours?.open ? convert12hTo24h(lounge.operatingHours.open) : "",
        closingTime: lounge.operatingHours?.close ? convert12hTo24h(lounge.operatingHours.close) : "",
        specialization: lounge.specialization || "",
        businessLocation: lounge.location?.address || "",
        businessLocation2: "",
        logoFile: null,
      });
      setLoungeImage(lounge.logo?.location || "/images/lounge.jfif");
      setBusinessEmail(lounge.businessEmail || "");
      setBusinessPhone(lounge.businessPhone || "");
      setIsCropperOpen(false);
      setSelectedCropFile(null);
    }
  }, [lounge, open]);

  useEffect(() => {
    if (hasValidCoordinates(businessCoordinates)) {
      formik.validateForm();
    }
  }, [businessCoordinates]);

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (file) {
      const validation = validateProfileImage(file);
      if (!validation.valid) {
        setFieldError("logoFile", validation.error);
        setFieldTouched("logoFile", true, false);
        e.target.value = "";
        return;
      }

      setSelectedCropFile(file);
      setIsCropperOpen(true);
      e.target.value = "";
    }
  }

  const handleCropSave = (croppedFile, previewUrl) => {
    setFieldValue("logoFile", croppedFile);
    setFieldTouched("logoFile", true, false);
    setLoungeImage(previewUrl);
    setIsCropperOpen(false);
    setSelectedCropFile(null);
  };

  const handleCropCancel = () => {
    setIsCropperOpen(false);
    setSelectedCropFile(null);
  };

  function handleSave() {
    handleSubmit();
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="min-w-4xl max-w-full">
          <DialogHeader>
            <DialogTitle className="text-3xl">Edit Lounge</DialogTitle>
          </DialogHeader>

          <div className="mt-6 space-y-6">
            {/* Profile Image */}
            <div className="relative inline-block">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200">
                <Image
                  src={loungeImage}
                  alt="Lounge"
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                />
              </div>
              <label
                htmlFor="image-upload"
                className="absolute h-8 flex justify-center items-center w-8 bottom-0 right-0 bg-white rounded-full p-1 cursor-pointer border border-gray-300 hover:bg-gray-50 shadow-xs"
                title="Change Profile Picture"
              >
                <span className="text-xl leading-none font-bold">+</span>
              </label>
              <input
                id="image-upload"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={handleImageChange}
              />
              {touched.logoFile && errors.logoFile && (
                <p className="text-red-600 text-xs mt-1">
                  {errors.logoFile}
                </p>
              )}
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-2 gap-4">
              {/* Lounge Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lounge Name
                </label>
                <input
                  name="loungeName"
                  value={values.loungeName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full px-3 py-2 rounded-md border ${errors.loungeName && touched.loungeName
                    ? "border-red-500 ring-1 ring-red-500"
                    : "border-gray-300"
                    }`}
                  placeholder="Lounge Name"
                />
                {errors.loungeName && touched.loungeName && (
                  <p className="text-red-600 text-[12px] mt-1">
                    {errors.loungeName}
                  </p>
                )}
              </div>

              {/* Business Email (Disabled) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Email
                </label>
                <input
                  type="email"
                  value={businessEmail}
                  readOnly
                  disabled
                  className="w-full px-3 py-2 rounded-md border border-gray-300 bg-gray-100 text-gray-600"
                />
              </div>

              {/* Business Phone (Disabled) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Phone Number
                </label>
                <input
                  type="tel"
                  value={businessPhone}
                  readOnly
                  disabled
                  className="w-full px-3 py-3 rounded-md border border-gray-300 bg-gray-100 text-gray-600"
                />
              </div>

              {/* Operating Hours */}
              <div>
                <TimeRangeInput
                  label="Operating Hours"
                  startName="openingTime"
                  endName="closingTime"
                  startValue={values.openingTime}
                  endValue={values.closingTime}
                  onChange={(e) => {
                    handleChange(e);
                    setFieldTouched(e.target.name, true, false);
                  }}
                  onBlur={handleBlur}
                  error={errors.openingTime || errors.closingTime}
                  touched={touched.openingTime || touched.closingTime}
                  variant="light"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Highlight Specialization
                </label>
                <input
                  type="text"
                  name="specialization"
                  value={values.specialization}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full px-3 py-2 rounded-md border ${errors.specialization && touched.specialization
                    ? "border-red-500 ring-1 ring-red-500"
                    : "border-gray-300"
                    }`}
                  placeholder="Enter your Specialization"
                />
                {errors.specialization && touched.specialization && (
                  <p className="text-red-600 text-[12px] mt-1">
                    {errors.specialization}
                  </p>
                )}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Location
                </label>
                <GooglePlacesAddressInput
                  type="text"
                  name="businessLocation"
                  value={values.businessLocation}
                  onChange={(e) => {
                    if (e.target.value !== lounge?.location?.address) {
                      setBusinessCoordinates({ lat: null, lng: null });
                    }
                    handleChange(e);
                  }}
                  onBlur={handleBlur}
                  onPlaceSelected={(coordinates) => setBusinessCoordinates(coordinates)}
                  onPlaceResolutionFailed={() => {
                    setBusinessCoordinates({ lat: null, lng: null });
                    setFieldTouched("businessLocation", true, true);
                  }}
                  className={`w-full px-3 py-2 rounded-md border ${errors.businessLocation && touched.businessLocation
                    ? "border-red-500 ring-1 ring-red-500"
                    : "border-gray-300"
                    }`}
                  placeholder="Enter your Business Location"
                />
                {errors.businessLocation && touched.businessLocation && (
                  <p className="text-red-600 text-[12px] mt-1">
                    {errors.businessLocation}
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="mt-8">
            <div className="w-full flex justify-center">
              <Button
                onClick={handleSave}
                disabled={isLoading}
                className="w-full max-w-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading && <Loader2 className="w-5 h-5 animate-spin" />}
                {isLoading ? "Saving..." : "Save"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Cropper Modal */}
      <ImageCropperModal
        open={isCropperOpen}
        onClose={handleCropCancel}
        imageFile={selectedCropFile}
        onCropSave={handleCropSave}
        targetSize={500}
        title="Crop Lounge Profile Picture"
      />
    </>
  );
};

export default EditProfileModal;
