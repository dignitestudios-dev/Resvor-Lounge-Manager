import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  LOCATION_SELECTION_ERROR,
  getLoungeLocationSelectionError,
  hasValidCoordinates,
  isValidSelectedLocation,
} from "../src/lib/utils/locationValidation.js";

describe("Lounge Manager Location Validation", () => {
  describe("1. Coordinate validation (hasValidCoordinates)", () => {
    test("accepts valid finite lat/lng pairs including boundary and zero values", () => {
      assert.equal(hasValidCoordinates({ lat: 40.7128, lng: -74.006 }), true);
      assert.equal(hasValidCoordinates({ lat: 0, lng: 0 }), true);
      assert.equal(hasValidCoordinates({ lat: -90, lng: 180 }), true);
      assert.equal(hasValidCoordinates({ lat: 90, lng: -180 }), true);
    });

    test("rejects null, undefined, empty, non-numeric, and out-of-range coordinates", () => {
      assert.equal(hasValidCoordinates(null), false);
      assert.equal(hasValidCoordinates(undefined), false);
      assert.equal(hasValidCoordinates({ lat: null, lng: null }), false);
      assert.equal(hasValidCoordinates({ lat: "", lng: "" }), false);
      assert.equal(hasValidCoordinates({ lat: 40.7, lng: null }), false);
      assert.equal(hasValidCoordinates({ lat: Number.NaN, lng: -74 }), false);
      assert.equal(hasValidCoordinates({ lat: 91, lng: 0 }), false);
      assert.equal(hasValidCoordinates({ lat: 0, lng: 181 }), false);
    });
  });

  describe("2. Selected Google Places validation (isValidSelectedLocation)", () => {
    test("accepts location when address matches selected Google Places suggestion and coordinates are valid", () => {
      const selected = {
        address: "350 5th Ave, New York, NY 10118, USA",
        selectedAddress: "Empire State Building, West 34th Street, New York, NY, USA",
        placeId: "ChIJaXQRs6lZwokRY6EFpJnhNNE",
        lat: 40.7484405,
        lng: -73.9856644,
      };

      assert.equal(
        isValidSelectedLocation(
          "Empire State Building, West 34th Street, New York, NY, USA",
          selected
        ),
        true
      );
      assert.equal(
        isValidSelectedLocation("350 5th Ave, New York, NY 10118, USA", selected),
        true
      );
    });

    test("rejects manually typed or edited address without matching Google Places selection", () => {
      assert.equal(
        isValidSelectedLocation("123 Fake Manual Street", { lat: null, lng: null }),
        false
      );
      assert.equal(
        isValidSelectedLocation("   ", { lat: 40.7, lng: -74.0 }),
        false
      );
      assert.equal(
        isValidSelectedLocation("Empire State Building edited", {
          address: "350 5th Ave, New York, NY 10118, USA",
          selectedAddress: "Empire State Building, West 34th Street, New York, NY, USA",
          lat: 40.7484405,
          lng: -73.9856644,
        }),
        false
      );
    });
  });

  describe("3. Create vs Edit form validation (getLoungeLocationSelectionError)", () => {
    test("create mode blocks manually typed addresses and allows valid selected suggestions", () => {
      assert.equal(
        getLoungeLocationSelectionError({
          value: "",
          coordinates: { lat: null, lng: null },
        }),
        undefined
      );

      assert.equal(
        getLoungeLocationSelectionError({
          value: "123 Manual Address",
          coordinates: { lat: null, lng: null },
        }),
        LOCATION_SELECTION_ERROR
      );

      assert.equal(
        getLoungeLocationSelectionError({
          value: "Times Square, Manhattan, NY, USA",
          coordinates: {
            selectedAddress: "Times Square, Manhattan, NY, USA",
            address: "Times Square, New York, NY 10036, USA",
            placeId: "ChIJmQJIxlVYwokRLgeuocVOGVU",
            lat: 40.758,
            lng: -73.9855,
          },
        }),
        undefined
      );
    });

    test("edit mode preserves unchanged existing address while blocking manual edits", () => {
      const existingAddress = "500 5th Ave, New York, NY";

      // Editing other profile fields without changing existing location works
      assert.equal(
        getLoungeLocationSelectionError({
          value: existingAddress,
          coordinates: { lat: null, lng: null },
          initialAddress: existingAddress,
        }),
        undefined
      );

      // Modifying location manually without selecting from suggestions is blocked
      assert.equal(
        getLoungeLocationSelectionError({
          value: "500 5th Ave, New York, NY ",
          coordinates: { lat: null, lng: null },
          initialAddress: existingAddress,
        }),
        LOCATION_SELECTION_ERROR
      );

      assert.equal(
        getLoungeLocationSelectionError({
          value: "999 Invalid Street",
          coordinates: { lat: null, lng: null },
          initialAddress: existingAddress,
        }),
        LOCATION_SELECTION_ERROR
      );

      // Selecting a new valid Google Places suggestion succeeds
      assert.equal(
        getLoungeLocationSelectionError({
          value: "Bryant Park, New York, NY, USA",
          coordinates: {
            selectedAddress: "Bryant Park, New York, NY, USA",
            address: "Bryant Park, New York, NY 10018, USA",
            placeId: "ChIJvbGg56pZwokRp_E3Jb3j4dI",
            lat: 40.7535965,
            lng: -73.9832326,
          },
          initialAddress: existingAddress,
        }),
        undefined
      );
    });
  });

  describe("4. Component and API guard integration checks", () => {
    test("GooglePlacesAddressInput verifies finite coordinates and avoids manual-entry fallback claim", () => {
      const content = fs.readFileSync(
        path.resolve("src/components/common/GooglePlacesAddressInput.jsx"),
        "utf8"
      );
      assert.ok(content.includes("hasValidCoordinates"));
      assert.ok(content.includes("latestValueRef.current !== address"));
      assert.ok(content.includes("selectedAddress: address"));
      assert.ok(content.includes("onPlaceResolutionFailed"));
      assert.equal(
        content.includes("you can enter an address manually"),
        false,
        "Should not advertise manual address entry when suggestions are unavailable"
      );
    });

    test("CreateLoungeModal, EditProfileModal, and PersonalDetails validate Google Places selection", () => {
      const createModal = fs.readFileSync(
        path.resolve("src/components/lounge-components/CreateLoungeModal.jsx"),
        "utf8"
      );
      const editModal = fs.readFileSync(
        path.resolve("src/components/profile/EditProfileModal.jsx"),
        "utf8"
      );
      const personalDetails = fs.readFileSync(
        path.resolve("src/components/onBoarding/PersonalDetails.jsx"),
        "utf8"
      );

      for (const fileText of [createModal, editModal, personalDetails]) {
        assert.ok(fileText.includes("getLoungeLocationSelectionError"));
        assert.ok(fileText.includes("onPlaceResolutionFailed"));
      }
      assert.ok(createModal.includes("isValidSelectedLocation"));
      assert.ok(editModal.includes("initialAddress: lounge?.location?.address"));
      assert.ok(personalDetails.includes("onPlaceSelected={updateBusinessCoordinates}"));
    });

    test("API submission layer and profile save handler block unvalidated location payloads", () => {
      const postApi = fs.readFileSync(
        path.resolve("src/lib/hooks/api/Post.jsx"),
        "utf8"
      );
      const profilePage = fs.readFileSync(
        path.resolve("src/app/dashboard/profile/page.jsx"),
        "utf8"
      );
      const floorPlanSetup = fs.readFileSync(
        path.resolve("src/components/onBoarding/FloorPlanSetup.jsx"),
        "utf8"
      );

      assert.ok(postApi.includes("isValidSelectedLocation(payload?.location, payload?.businessCoordinates)"));
      assert.ok(postApi.includes("payload?.location !== undefined"));
      assert.ok(postApi.includes("!isValidSelectedLocation(payload.location, payload.coordinates)"));
      assert.ok(profilePage.includes("hasValidCoordinates(data.businessCoordinates)"));
      assert.ok(floorPlanSetup.includes("isValidSelectedLocation(values.location, values.businessCoordinates)"));
    });
  });
});
