import { useMutation } from "@tanstack/react-query";
import axios from "../../../axios";
import { phoneToE164 } from "@/lib/utils";
import Cookies from "js-cookie";
import { requestForToken } from "@/lib/firebase";
import {
  LOCATION_SELECTION_ERROR,
  isValidSelectedLocation,
} from "@/lib/utils/locationValidation";

// Helper function to convert data URL to File object
const dataURLtoFile = (dataurl, filename) => {
  try {
    const arr = dataurl.split(",");
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  } catch (error) {
    console.error("Error converting data URL to File:", error);
    return null;
  }
};

// Example: Login Mutation
export const submitLogin = async (credentials) => {
  const { data } = await axios.post("/auth/login", credentials);
  return data;
};

export const submitForgotPassword = async (credentials) => {
  const { data } = await axios.post("/auth/forgot", credentials);
  return data;
};

export const submitVerifyForgotEmail = async (credentials) => {
  const { data } = await axios.post("/auth/verify-otp", credentials);
  return data;
};

export const submitUpdatePassword = async (credentials) => {
  const { data } = await axios.post("/auth/update-password", credentials);
  return data;
};

export const submitResendForgotOtp = async (credentials) => {
  const { data } = await axios.post(
    "/auth/email-verification-otp",
    credentials,
  );
  return data;
};

export const submitLogout = async (payload) => {
  let fcmToken =
    (typeof payload === "string" ? payload : payload?.fcmToken) ||
    Cookies.get("fcmToken") ||
    (typeof window !== "undefined" ? localStorage.getItem("fcmToken") : null);

  if (!fcmToken && typeof window !== "undefined") {
    try {
      fcmToken = await requestForToken();
    } catch (e) {
      console.error("Failed to get FCM token during logout:", e);
    }
  }

  const { data } = await axios.post("/auth/logout", {
    fcmToken: fcmToken || "",
  });

  Cookies.remove("fcmToken", { path: "/" });
  if (typeof window !== "undefined") {
    localStorage.removeItem("fcmToken");
  }

  return data;
};

export const submitUpdateFcmToken = async (fcmToken) => {
  const { data } = await axios.post("/auth/update-fcm", fcmToken);
  return data;
};

export const submitSignUp = async (payload) => {
  const { data } = await axios.post("/auth/onboarding/register", payload);
  return data;
};

export const submitVerifyEmail = async (credentials) => {
  const { data } = await axios.post(
    "/auth/onboarding/verify-email",
    credentials,
  );
  return data;
};

export const submitVerifyMobileNumber = async (credentials) => {
  const { data } = await axios.post(
    "/auth/onboarding/verify-mobile-number",
    credentials,
  );
  return data;
};
export const submitSendOnboardingOtp = async () => {
  const { data } = await axios.post("/auth/onboarding/send-otp");
  return data;
};
export const submitCreateLounge = async (payload) => {
  if (!isValidSelectedLocation(payload?.location, payload?.businessCoordinates)) {
    const error = new Error(LOCATION_SELECTION_ERROR);
    error.response = { data: { message: LOCATION_SELECTION_ERROR } };
    throw error;
  }

  // Format combined data into FormData
  const formData = new FormData();

  // Basic fields
  formData.append("name", payload.name);
  formData.append("businessEmail", payload.email);
  formData.append("businessPhone", phoneToE164(payload.phone));
  formData.append("specialization", payload.specialization);
  formData.append("description", payload.description || "");
  // formData.append("role", payload.role);
  // formData.append("offers", payload.offers);

  // Operating Hours
  if (payload.operatingHours && typeof payload.operatingHours === "string") {
    const hours = payload.operatingHours.split(" - ");
    if (hours.length === 2) {
      formData.append("operatingHours[open]", hours[0].trim());
      formData.append("operatingHours[close]", hours[1].trim());
    } else {
      formData.append("operatingHours[open]", payload.operatingHours);
      formData.append("operatingHours[close]", payload.operatingHours);
    }
  } else {
    formData.append("operatingHours[open]", "");
    formData.append("operatingHours[close]", "");
  }

  // Location
  formData.append("location[address]", payload.location);
  if (payload.businessCoordinates?.lat != null && payload.businessCoordinates?.lng != null) {
    formData.append("location[coordinates][lat]", payload.businessCoordinates.lat);
    formData.append("location[coordinates][lng]", payload.businessCoordinates.lng);
  }
  formData.append("regularTables", payload.regularTables);
  formData.append("vipTables", payload.vipTables);

  // Logo File
  if (payload.userImage) {
    formData.append("logo", payload.userImage);
  }

  // Images Array
  if (payload.images && Array.isArray(payload.images)) {
    // formData.append(`images`, payload.images[0]);

    payload.images.forEach((image, index) => {
      formData.append(`images`, image);
    });
  }

  // Floor Plan Image
  if (payload.floorPlan) {
    formData.append("floorPlanImage", payload.floorPlan);
  }

  // Lounge Tags
  if (payload.loungeTags && Array.isArray(payload.loungeTags)) {
    payload.loungeTags.forEach((tag) => {
      formData.append("tags", tag);
    });
  }

  // Services
  if (payload.services && Array.isArray(payload.services)) {
    payload.services.forEach((service, serviceIndex) => {
      // Add service basic fields
      const priceInCents = Math.round(Number(service.price || 0) * 100);
      formData.append(`services[${serviceIndex}][name]`, service.serviceName);
      formData.append(`services[${serviceIndex}][price]`, priceInCents);
      formData.append(
        `services[${serviceIndex}][description]`,
        service.description,
      );

      // Add service images
      if (service.images && Array.isArray(service.images)) {
        service.images.forEach((image) => {
          let imageFile = image;

          // Check if image is a File object or data URL string
          if (image instanceof File) {
            imageFile = image;
          } else if (typeof image === "object" && image.url) {
            // Image is an object with url property (base64 data URL)
            imageFile = dataURLtoFile(image.url, image.name);
          }

          // Append image to FormData
          if (imageFile) {
            formData.append(`serviceImages_${serviceIndex}`, imageFile);
          }
        });
      }
    });
  }

  console.debug("Create lounge FormData:", [...formData.entries()].filter(([key]) => key.startsWith("location[")));
  const { data } = await axios.post("/lounges", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
};

export const submitUpdateLounge = async (payload) => {
  if (
    payload?.location !== undefined &&
    !isValidSelectedLocation(payload.location, payload.coordinates)
  ) {
    const error = new Error(LOCATION_SELECTION_ERROR);
    error.response = { data: { message: LOCATION_SELECTION_ERROR } };
    throw error;
  }

  const formData = new FormData();
  console.log("UPDATE LOUNGE RECEIVED:", payload);

  // Basic fields (only add if present in payload)
  if (payload.name !== undefined) formData.append("name", payload.name);
  if (payload.email !== undefined) formData.append("businessEmail", payload.email);
  if (payload.phone !== undefined) formData.append("businessPhone", phoneToE164(payload.phone));
  if (payload.specialization !== undefined) formData.append("specialization", payload.specialization);
  if (payload.description !== undefined) formData.append("description", payload.description);

  // Operating Hours
  if (payload.operatingHours !== undefined) {
    if (payload.operatingHours && typeof payload.operatingHours === "string") {
      const hours = payload.operatingHours.split(" - ");
      if (hours.length === 2) {
        formData.append("operatingHours[open]", hours[0].trim());
        formData.append("operatingHours[close]", hours[1].trim());
      } else {
        formData.append("operatingHours[open]", payload.operatingHours);
        formData.append("operatingHours[close]", payload.operatingHours);
      }
    } else if (payload.operatingHours === null) {
      formData.append("operatingHours[open]", "");
      formData.append("operatingHours[close]", "");
    }
  }

  // Location
  // Location
  if (payload.location !== undefined) {
    formData.append("location[address]", payload.location);

    if (
      payload.coordinates?.lat != null &&
      payload.coordinates?.lng != null
    ) {
      formData.append(
        "location[coordinates][lat]",
        payload.coordinates.lat
      );

      formData.append(
        "location[coordinates][lng]",
        payload.coordinates.lng
      );
    }
  }

  console.debug("Update lounge FormData:", [...formData.entries()].filter(([key]) => key.startsWith("location[")));

  // Tables
  if (payload.regularTables !== undefined) formData.append("regularTables", payload.regularTables);
  if (payload.vipTables !== undefined) formData.append("vipTables", payload.vipTables);

  // Logo File
  if (payload.userImage !== undefined && payload.userImage !== null) {
    formData.append("logo", payload.userImage);
  }

  // Images Array (New Gallery Files to upload)
  if (payload.images !== undefined && Array.isArray(payload.images)) {
    payload.images.forEach((image, index) => {
      let imageFile = image;
      if (typeof image === "string" && image.startsWith("data:")) {
        imageFile = dataURLtoFile(image, `gallery_image_${index}.png`);
      }
      if (imageFile) {
        formData.append("images", imageFile);
      }
    });
  }

  // Delete Images Array (Gallery images to remove)
  if (payload.deleteImages !== undefined) {
    const toDelete = Array.isArray(payload.deleteImages)
      ? payload.deleteImages
      : [payload.deleteImages];
    toDelete.forEach((id) => {
      if (id) {
        formData.append("deleteImages", id);
      }
    });
  }

  // Floor Plan Image
  if (payload.floorPlan !== undefined && payload.floorPlan !== null) {
    formData.append("floorPlanImage", payload.floorPlan);
  }

  // Lounge Tags
  if (payload.loungeTags !== undefined && Array.isArray(payload.loungeTags)) {
    payload.loungeTags.forEach((tag) => {
      formData.append("tags", tag);
    });
  }

  const { data } = await axios.patch("/lounges", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
};

export const switchLounge = async (payload) => {
  const { data } = await axios.patch("/lounges/switch", payload);

  return data;
};

export const submitWalletTopup = async (payload) => {
  const { data } = await axios.post("/wallet/topup/intent", payload);
  return data;
};

export const submitCreateCampaign = async (payload) => {
  const formData = new FormData();
  formData.append("channel", payload.channel || "email");

  if (payload.sendToGuestbook !== undefined) {
    formData.append("sendToGuestbook", payload.sendToGuestbook ? "true" : "false");
  }

  if (payload.recipients && Array.isArray(payload.recipients) && payload.recipients.length > 0) {
    payload.recipients.forEach((email, index) => {
      formData.append(`recipients[${index}]`, email);
    });
  }

  // Support array of images (multi-flyer) with fallback to single image
  const images = Array.isArray(payload.images)
    ? payload.images
    : payload.image
      ? [payload.image]
      : [];
  images.forEach((img, i) => {
    if (img) formData.append(`images[${i}]`, img);
  });

  // Support array of additionalInfo (one per flyer) with fallback to single string
  const infos = Array.isArray(payload.additionalInfos)
    ? payload.additionalInfos
    : [payload.additionalInfo || ""];
  infos.forEach((info, i) => {
    formData.append(`additionalInfo[${i}]`, info || "");
  });

  const { data } = await axios.post("/campaigns", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
};

export const retryCampaign = async (campaignId) => {
  const { data } = await axios.post(`/campaigns/${campaignId}/retry`);
  return data;
};

export const getCampaigns = async ({ page = 1, limit = 10 } = {}) => {
  const { data } = await axios.get("/campaigns", {
    params: { page, limit },
  });
  return data;
};

export const getCampaignById = async (campaignId) => {
  const { data } = await axios.get(`/campaigns/${campaignId}`);
  return data;
};

export const submitAddService = async (payload) => {
  const { data } = await axios.post("/lounges/services", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return data;
};

export const submitUpdateService = async ({ serviceId, payload }) => {
  const { data } = await axios.patch(
    `/lounges/services/${serviceId}`,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return data;
};

export const submitChangePassword = async (payload) => {
  const { data } = await axios.post("/auth/change-password", payload);

  return data;
};

export const submitUpdatePhoneNumber = async (payload) => {
  const { data } = await axios.patch("/auth/onboarding/phone-number", payload);
  return data;
};
