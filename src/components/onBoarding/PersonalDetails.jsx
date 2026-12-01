/* eslint-disable react/prop-types */

import AuthButton from "../auth/AuthButton";
import { useFormik } from "formik";
import AuthInput from "../auth/AuthInput";
import PhoneInput from "../auth/PhoneInput";
import { useCallback, useEffect, useRef, useState } from "react";
import TagsInputField from "./TagsInputField";
import { FaArrowLeftLong } from "react-icons/fa6";
import { personalDetailsValues } from "@/lib/init/personalDetailsValues";
import { personalDetailsSchema } from "@/lib/schema/onboarding/personalDetailsSchema";
import ImageCropperModal from "@/components/common/ImageCropperModal";
import { validateProfileImage } from "@/lib/utils/cropImage";
import { ErrorToast } from "../ui/toaster";
import {
  handleFormattedOperatingHoursChange,
  phoneFormatter,
  validateImageResolution,
} from "@/lib/utils";
import PersonalDetailsRemaining from "./PersonalDetailsRemaining";
import FloorPlanSetup from "./FloorPlanSetup";
import { LogOutIcon } from "lucide-react";
import TimeRangeInput from "../auth/TimeRangeInput";
import LoungeTags from "./LoungeTags";
import GooglePlacesAddressInput from "@/components/common/GooglePlacesAddressInput";
import {
  getLoungeLocationSelectionError,
  hasValidCoordinates,
} from "@/lib/utils/locationValidation";

const PersonalDetails = ({ handleNext, handlePrevious, setCurrentState }) => {
  const [userImage, setUserImage] = useState("");
  const [remainingDetails, setRemainingDetails] = useState(false);
  const [combinedData, setCombinedData] = useState({});
  const [imageError, setImageError] = useState("");
  const [isLogoCropperOpen, setIsLogoCropperOpen] = useState(false);
  const [selectedLogoFile, setSelectedLogoFile] = useState(null);
  const [businessCoordinates, setBusinessCoordinates] = useState({
    lat: null,
    lng: null,
  });
  const businessCoordinatesRef = useRef({ lat: null, lng: null });
  const updateBusinessCoordinates = useCallback((coordinates) => {
    businessCoordinatesRef.current = coordinates;
    setBusinessCoordinates(coordinates);
  }, []);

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
    validateForm,
  } = useFormik({
    initialValues: personalDetailsValues,
    validationSchema: personalDetailsSchema,
    validate: (values) => {
      const locationError = getLoungeLocationSelectionError({
        value: values.location,
        coordinates: businessCoordinatesRef.current,
      });
      return locationError ? { location: locationError } : {};
    },
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      try {
        const locationError = getLoungeLocationSelectionError({
          value: values.location,
          coordinates: businessCoordinatesRef.current,
        });
        if (locationError) {
          setFieldTouched("location", true, false);
          setFieldError("location", locationError);
          return;
        }
        // Pass data to next step
        setCombinedData((prev) => ({
          ...prev,
          ...values,
          businessCoordinates: businessCoordinatesRef.current,
        }));
        setRemainingDetails("remainingDetails");
      } catch (error) {
        if (error.code === "NO_INTERNET") {
          ErrorToast(error.message);
        } else {
          ErrorToast(
            error.response?.data?.message ||
            "An error occurred during logout. Please try again.",
          );
        }
      }
    },
  });

  useEffect(() => {
    if (hasValidCoordinates(businessCoordinates)) {
      validateForm();
    }
  }, [businessCoordinates, validateForm]);

  const handleFileChange = async (e) => {
    const file = e.currentTarget.files?.[0];
    setImageError("");

    if (file) {
      const validation = validateProfileImage(file);
      if (!validation.valid) {
        setImageError(validation.error);
        ErrorToast(validation.error);
        e.currentTarget.value = "";
        return;
      }

      setSelectedLogoFile(file);
      setIsLogoCropperOpen(true);
      e.currentTarget.value = "";
    }
  };

  const handleLogoCropSave = (croppedFile, previewUrl) => {
    setImageError("");
    setUserImage(croppedFile);
    setFieldValue("userImage", croppedFile);
    setIsLogoCropperOpen(false);
    setSelectedLogoFile(null);
  };

  const handleLogoCropCancel = () => {
    setIsLogoCropperOpen(false);
    setSelectedLogoFile(null);
  };

  const handleRemainingData = (data) => {
    setCombinedData((prev) => ({ ...prev, ...data }));
    setRemainingDetails("floorPlan");
  };

  const formatTo12Hour = (time) => {
    const [hour, minute] = time?.split(":");

    const h = Number(hour);

    const ampm = h >= 12 ? "PM" : "AM";

    const formattedHour = h % 12 || 12;

    return `${formattedHour}:${minute} ${ampm}`;
  };

  const operatingHours = `${formatTo12Hour(
    values.openingTime,
  )} - ${formatTo12Hour(values.closingTime)}`;

  return (
    <>
      {remainingDetails === "remainingDetails" ? (
        <PersonalDetailsRemaining
          handleNext={handleRemainingData}
          handlePrevious={(remainingData) => {
            if (remainingData) {
              setCombinedData((prev) => ({ ...prev, ...remainingData }));
            }
            setRemainingDetails(false);
          }}
          previousData={{
            ...values,
            ...combinedData,
            operatingHours: operatingHours,
          }}
        />
      ) : remainingDetails === "floorPlan" ? (
        <FloorPlanSetup
          handleNext={handleNext}
          handlePrevious={(floorPlanData) => {
            if (floorPlanData) {
              setCombinedData((prev) => ({ ...prev, ...floorPlanData }));
            }
            setRemainingDetails("remainingDetails");
          }}
          combinedData={combinedData}
          setCurrentState={setCurrentState}
        />
      ) : (
        <div className="flex flex-col justify-center items-center h-auto ">
          <div className="flex justify-end absolute top-10 w-[600px]">
            <button
              className="group relative bg-white rounded-md p-2 cursor-pointer"
              type="button"
              onClick={() => handlePrevious()}
            >
              {/* Tooltip text */}
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 scale-0 rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-all group-hover:scale-100 group-hover:opacity-100">
                Logout
              </span>

              <LogOutIcon color="black" size={24} />
            </button>
          </div>
          <div className="mt-4 xxl:w-[400px] lg:w-[500px] xxl:ml-12 text-center space-y-4">
            <p className="xxl:text-[48px] text-[32px] text-[#E6E6E6] font-[600] capitalize">
              Create Your <br />
              Lounge Account
            </p>
            <p className="xxl:text-[26px] text-[16px] text-[#E6E6E6]">
              Please enter your details to create an account.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="xxl:space-y-8 space-y-6 xxl:w-[650px] lg:w-[600px] md:w-[550px] w-[320px] mt-10">
              <div className="flex items-center xl:w-[500px] lg:w-[400px] md:w-[500px] w-[320px]">
                <div className="md:w-[80px] w-[60px] md:h-[80px] h-[60px] rounded-full  overflow-hidden">
                  <img
                    className="object-cover md:w-[80px] w-[60px] md:h-[80px] h-[60px] "
                    src={
                      values.userImage
                        ? typeof values.userImage === "string"
                          ? values.userImage
                          : URL.createObjectURL(values.userImage)
                        : "/images/uploadIcon.png"
                    }
                    alt="business logo"
                  />
                </div>
                <div className="pl-2 ">
                  <p className="text-[#BEC2C9]">
                    <span className="relative text-white capitalize underline pl-4">
                      Business Logo
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => handleFileChange(e)}
                        className="absolute inset-0 opacity-0 cursor-pointer -left-24"
                      />
                    </span>
                  </p>
                  {imageError && (
                    <p className="text-red-600 text-xs mt-1">{imageError}</p>
                  )}
                  {touched.userImage && errors.userImage && (
                    <p className="text-red-600 text-xs mt-1">
                      {errors.userImage}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className=" w-full">
                  <AuthInput
                    label={"Lounge Name"}
                    text={"loungeName"}
                    placeholder={"Enter your lounge name"}
                    type={"text"}
                    id={"name"}
                    name={"name"}
                    maxLength={100}
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors?.name}
                    touched={touched?.name}
                  />
                </div>
                <div className=" w-full">
                  <AuthInput
                    label={"Business Email"}
                    text={"email"}
                    placeholder={"Enter your email address"}
                    type={"email"}
                    id={"email"}
                    name={"email"}
                    maxLength={60}
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors?.email}
                    touched={touched?.email}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className=" w-full">
                  <PhoneInput
                    label={"Business Phone Number"}
                    id={"phone"}
                    name={"phone"}
                    value={phoneFormatter(values.phone)}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors?.phone}
                    touched={touched?.phone}
                  />
                </div>
                <div className=" w-full">
                  {/* <AuthInput
                    label={"Operating Hours"}
                    text={"operatingHours"}
                    placeholder={"00:00 - 00:00"}
                    type={"text"}
                    id={"operatingHours"}
                    name={"operatingHours"}
                    maxLength={30}
                    value={values.operatingHours}
                    onChange={handleFormattedOperatingHoursChange}
                    onBlur={handleBlur}
                    error={errors?.operatingHours}
                    touched={touched?.operatingHours}
                  /> */}
                  <TimeRangeInput
                    label="Operating Hours"
                    startName="openingTime"
                    endName="closingTime"
                    startValue={values.openingTime}
                    endValue={values.closingTime}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.openingTime || errors.closingTime}
                    touched={touched.openingTime || touched.closingTime}
                  />
                </div>
              </div>

              {/* <div className="grid grid-cols-1 gap-3">
                <div className="w-full">
                  <AuthInput
                    label={"Highlight Offers"}
                    text={"offers"}
                    placeholder={"Enter your Offers"}
                    type={"text"}
                    id={"offers"}
                    name={"offers"}
                    maxLength={250}
                    value={values.offers}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors?.offers}
                    touched={touched?.offers}
                  />
                </div>
              </div> */}

              <div className="mt-4">
                <LoungeTags
                  label="Lounge Tags"
                  value={values.loungeTags}
                  onChange={(tags) => setFieldValue("loungeTags", tags)}
                  placeholder="Type tag and press Enter..."
                  error={errors?.loungeTags}
                  touched={touched?.loungeTags}
                />
              </div>

              <div className="mt-4">
                <label className="block text-[14px] font-[500] mb-2 text-white">
                  Business Location
                </label>
                <GooglePlacesAddressInput
                  name="location"
                  id="location"
                  value={values.location}
                  onChange={(e) => {
                    updateBusinessCoordinates({ lat: null, lng: null });
                    handleChange(e);
                  }}
                  onBlur={handleBlur}
                  onPlaceSelected={updateBusinessCoordinates}
                  onPlaceResolutionFailed={() => {
                    updateBusinessCoordinates({ lat: null, lng: null });
                    setFieldTouched("location", true, true);
                  }}
                  maxLength={100}
                  placeholder="Enter your Location"
                  className={`w-full px-4 py-3 text-sm text-white rounded-[15px] bg-white/10 backdrop-blur-[28px] border ${touched.location && errors.location ? "border-red-500" : "border-white/20"} placeholder:text-gray-300 placeholder:text-[12px] placeholder:font-light focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/20 transition-all duration-200`}
                />
                {touched.location && errors.location && (
                  <p className="text-red-600 text-xs mt-1">
                    {errors.location}
                  </p>
                )}
              </div>
              {/* <div>
                <img
                  src={"/images/mapImg.png"}
                  alt="map"
                  className="mt-1 rounded-xl"
                />
              </div> */}

              <div className="mt-4">
                <label className="block text-[14px] font-[500] mb-2 text-white">
                  Select Your Role
                </label>
                <div className="flex gap-6 items-center">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="lounge_manager"
                      checked={values.role === "lounge_manager"}
                      onChange={(e) => setFieldValue("role", e.target.value)}
                    />
                    <span className="text-white text-sm">Lounge Manager</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value="promoter"
                      checked={values.role === "promoter"}
                      onChange={(e) => setFieldValue("role", e.target.value)}
                    />
                    <span className="text-white text-sm">Promoter</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="mt-6 ">
              <div className="xxl:w-[650px] w-[600px] mt-1 mb-4">
                <AuthButton text={"Next"} />
              </div>
            </div>
          </form>
        </div>
      )}

      <ImageCropperModal
        open={isLogoCropperOpen}
        onClose={handleLogoCropCancel}
        imageFile={selectedLogoFile}
        onCropSave={handleLogoCropSave}
        targetSize={500}
        title="Crop Lounge Logo"
      />
    </>
  );
};

export default PersonalDetails;
