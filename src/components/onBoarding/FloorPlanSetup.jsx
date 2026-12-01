/* eslint-disable react/prop-types */

import AuthButton from "../auth/AuthButton";
import { useFormik } from "formik";
import AuthInput from "../auth/AuthInput";
import { floorPlanSetupValues } from "@/lib/init/floorPlanSetupValues";
import { floorPlanSetupSchema } from "@/lib/schema/onboarding/floorPlanSetupSchema";
import { ErrorToast } from "../ui/toaster";
import {
  LOCATION_SELECTION_ERROR,
  isValidSelectedLocation,
} from "@/lib/utils/locationValidation";
import { useCreateLounge } from "@/lib/hooks/mutations/OnBoardingMutations";
import { useUpdateFcmToken } from "@/lib/hooks/mutations/AuthMutations";
import { updateAuthCache, validateImageResolution } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { requestForToken } from "@/lib/firebase";
import Cookies from "js-cookie";
import imageCompression from   "browser-image-compression"; 
const FloorPlanSetup = ({ handlePrevious, combinedData = {} }) => {
  const createLoungeMutation = useCreateLounge();
  const updateFcmMutation = useUpdateFcmToken();
  const queryClient = useQueryClient();
  const handleTablesChange = (e) => {
    const { name, value } = e.target;
    // Keep digits only
    let sanitizedValue = value.replace(/\D/g, "");
    // Restrict max value
    if (Number(sanitizedValue) > 999) {
      sanitizedValue = "999";
    }
    setFieldValue(name, sanitizedValue);
  };

  const { values, handleBlur, handleSubmit, errors, touched, setFieldValue } =
    useFormik({
      initialValues: floorPlanSetupValues(combinedData),
      validationSchema: floorPlanSetupSchema,
      validateOnChange: true,
      validateOnBlur: true,
      onSubmit: async (values) => {
        try {
          if (!isValidSelectedLocation(values.location, values.businessCoordinates)) {
            ErrorToast(LOCATION_SELECTION_ERROR);
            return;
          }
          // Submit combined data to API
          const response = await createLoungeMutation.mutateAsync(values);

          updateAuthCache(queryClient, {
            sessionType: response?.data?.tokenType,
            onboardingStep: "completed",
          });

          // Now that we have a real access_token, request FCM token and update backend silently
          try {
            const fcmToken = await requestForToken();
            if (fcmToken) {
              Cookies.set("fcmToken", fcmToken, { expires: 365, path: "/" });
              if (typeof window !== "undefined") {
                localStorage.setItem("fcmToken", fcmToken);
              }
              await updateFcmMutation.mutateAsync({ fcmToken });
            }
          } catch (fcmError) {
            // FCM failure is non-critical — silently ignore
            console.warn("FCM token update failed (non-critical):", fcmError);
          }
        } catch (error) {
          console.log("error==> 44", error);
          if (error.code === "NO_INTERNET") {
            ErrorToast(error.message);
          } else {
            ErrorToast(
              error.response?.data?.message ||
              "An error occurred. Please try again.",
            );
          }
        }
      },
    });

 const handleFloorPlanChange = async (e) => {
  const file = e.currentTarget.files?.[0];

  if (!file) return;

  try {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      ErrorToast("Only JPEG and PNG formats are allowed");
      return;
    }

    // Validate original image resolution
    const isValidResolution = await validateImageResolution(file);

    if (!isValidResolution) {
      ErrorToast("Image resolution must be at least 215x215");
      return;
    }

    // Compress image
    const compressedFile = await imageCompression(file, {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      initialQuality: 0.8,
    });

    // Final compressed size validation
    if (compressedFile.size > 5 * 1024 * 1024) {
      ErrorToast("Floor plan must be under 5MB after compression.");
      return;
    }

    const optimizedFile = new File(
      [compressedFile],
      file.name,
      {
        type: compressedFile.type,
        lastModified: Date.now(),
      }
    );

    setFieldValue("floorPlan", optimizedFile);

  } catch (error) {
    console.error("Floor plan compression error:", error);
    ErrorToast("Unable to process floor plan. Please try another image.");
  } finally {
    e.target.value = "";
  }
};

  return (
    <div className="flex flex-col justify-center items-center h-auto">
      <div className="flex justify-end absolute top-20 w-[600px]">
        <button
          className="group relative bg-white rounded-md p-2 cursor-pointer"
          type="button"
          onClick={() => handlePrevious(values)}
        >
          {/* Tooltip text */}
          <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 scale-0 rounded bg-gray-900 px-2 py-1 text-xs text-white opacity-0 transition-all group-hover:scale-100 group-hover:opacity-100">
            Back
          </span>

          <ArrowLeft color="black" size={24} />
        </button>
      </div>
      <div className="mt-4 xxl:w-[400px] xxl:ml-12 text-center space-y-4">
        <p className="xxl:text-[48px] text-[32px] text-[#E6E6E6] font-[600] capitalize">
          Set Up Your <br />
          Lounge Floor Plan
        </p>
        <p className="xxl:text-[26px] text-[16px] text-[#E6E6E6]">
          Upload your lounge&apos;s floor plan to give guests <br /> seating
          experience.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="xxl:space-y-8 space-y-6 xxl:w-[650px] lg:w-[450px] md:w-[550px] w-[320px] mt-10">
          {/* Floor Plan Upload */}
          {/* Floor Plan Upload */}
          <div className="space-y-2">
            <label className="block text-[14px] font-[500] mb-2 text-white">
              Upload Floor Plan
            </label>

            <div className="relative w-full h-[220px] rounded-[15px] overflow-hidden border border-dashed border-white/30 bg-white/10 backdrop-blur-[28px]">
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFloorPlanChange}
                className="absolute inset-0 opacity-0 cursor-pointer z-20"
              />

              {values.floorPlan ? (
                <>
                  <img
                    src={
                      typeof values.floorPlan === "string"
                        ? values.floorPlan
                        : URL.createObjectURL(values.floorPlan)
                    }
                    alt="Floor Plan Preview"
                    className="w-full h-full object-cover"
                  />

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition flex flex-col items-center justify-center text-white z-10">
                    <div className="text-2xl mb-2">+</div>
                    <p className="underline text-sm font-light">
                      Click to change floor plan
                    </p>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 text-[12px] font-light">
                  <div className="text-2xl mb-2 text-white">+</div>
                  <p className="underline">Upload Floor Plan</p>
                </div>
              )}
            </div>

            {touched.floorPlan && errors.floorPlan && (
              <p className="text-red-600 text-xs">{errors.floorPlan}</p>
            )}
          </div>

          {/* Floor Plan Preview */}
          {/* {values.floorPlan && (
            <div className="rounded-[20px] border-2 border-white/20 bg-white/5 backdrop-blur p-4">
              <p className="text-white font-[500] mb-3">Floor Plan Preview</p>
              <img
                src={
                  typeof values.floorPlan === "string"
                    ? values.floorPlan
                    : URL.createObjectURL(values.floorPlan)
                }
                alt="floor plan preview"
                className="w-full h-[200px] object-cover rounded-lg"
              />
            </div>
          )} */}

          {/* Regular Tables */}
          <div className="mt-4">
            <AuthInput
              label={"Regular Tables"}
              text={"regularTables"}
              placeholder={"Enter number of tables"}
              type={"text"}
              id={"regularTables"}
              name={"regularTables"}
              value={values.regularTables}
              onChange={handleTablesChange}
              onBlur={handleBlur}
              error={errors?.regularTables}
              touched={touched?.regularTables}
              maxLength={3}
            />
          </div>

          {/* VIP Tables */}
          <div className="mt-4">
            <AuthInput
              label={"VIP Tables"}
              text={"vipTables"}
              placeholder={"Enter number of VIP tables"}
              type={"text"}
              id={"vipTables"}
              name={"vipTables"}
              value={values.vipTables}
              onChange={handleTablesChange}
              onBlur={handleBlur}
              error={errors?.vipTables}
              touched={touched?.vipTables}
              maxLength={3}
            />
          </div>
        </div>

        <div className="mt-6">
          <div className="xxl:w-[650px] w-[450px] mt-1 mb-4">
            <AuthButton
              text={"Submit"}
              // disabled={
              //   Object.keys(errors).length > 0 || createLoungeMutation.isPending
              // }
              loading={createLoungeMutation.isPending}
            />
          </div>
        </div>
      </form>
    </div>
  );
};

export default FloorPlanSetup;
