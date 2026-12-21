import { useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, type NavigationProp } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Crypto from "expo-crypto";
import * as ImagePicker from "expo-image-picker";
import { ApiError } from "../api/client";
import {
  createScanApi,
  uploadScanPhotoApi,
  type ChecklistItem,
  type PhotoUpload,
  type Scan,
} from "../api/scans.api";
import { useAuth } from "../context/auth-context";
import { useScanSync } from "../context/scan-sync-context";
import { checkOnline } from "../lib/network";
import type { QueuedScan } from "../lib/offline-queue";
import type { RootTabParamList } from "../navigation/root-tabs";
import { authColors, colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";
import { FormMessage } from "../ui/AuthShell";
import { ScanConfirmScreen, type PhotoStatus } from "./scan-confirm-screen";

type Step = "scan" | "details" | "confirm";

const CHECKLIST_ITEMS = ["Floors cleaned", "Surfaces wiped", "Bins emptied", "Supplies restocked"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const NOTE_LIMIT = 1000;

type Draft = {
  scanId: string;
  qrToken: string;
  scannedAt: string;
};

function freshChecklist(): ChecklistItem[] {
  return CHECKLIST_ITEMS.map((item) => ({ item, done: false }));
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function statusOf(error: unknown): number {
  return error instanceof ApiError ? error.status : 0;
}

function photoType(asset: ImagePicker.ImagePickerAsset): string {
  if (asset.mimeType) return asset.mimeType;
  const name = (asset.fileName ?? asset.uri).toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function photoName(asset: ImagePicker.ImagePickerAsset, type: string): string {
  if (asset.fileName) return asset.fileName;
  const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `scan-photo.${extension}`;
}

export function ScanScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const navigation = useNavigation<NavigationProp<RootTabParamList>>();
  const queryClient = useQueryClient();
  const { token } = useAuth();
  const {
    items: queuedItems,
    pendingCount,
    isOnline,
    isSyncing,
    queueScan,
    syncNow,
    retryFailed,
    removeQueued,
  } = useScanSync();
  const [permission, requestPermission] = useCameraPermissions();
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [syncFailure, setSyncFailure] = useState<string | null>(null);

  const [step, setStep] = useState<Step>("scan");
  const [manualToken, setManualToken] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(freshChecklist);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<PhotoUpload | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [rejectedCode, setRejectedCode] = useState(false);

  const [savedScan, setSavedScan] = useState<Scan | null>(null);
  const [photoStatus, setPhotoStatus] = useState<PhotoStatus>("none");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoRetrying, setPhotoRetrying] = useState(false);

  const scanLocked = useRef(false);
  const submitLocked = useRef(false);

  function beginDetails(rawToken: string) {
    const qrToken = rawToken.trim();
    if (!qrToken || scanLocked.current) return;
    scanLocked.current = true;
    setDraft({
      scanId: Crypto.randomUUID(),
      qrToken,
      scannedAt: new Date().toISOString(),
    });
    setChecklist(freshChecklist());
    setNote("");
    setPhoto(null);
    setPhotoMessage(null);
    setSubmitError(null);
    setRejectedCode(false);
    setManualToken("");
    setStep("details");
  }

  function resetToScan() {
    scanLocked.current = false;
    submitLocked.current = false;
    setDraft(null);
    setSavedScan(null);
    setPendingConfirmation(false);
    setSyncFailure(null);
    setPhoto(null);
    setPhotoStatus("none");
    setPhotoError(null);
    setSubmitError(null);
    setRejectedCode(false);
    setStep("scan");
  }

  function toggleChecklist(item: string) {
    setChecklist((current) =>
      current.map((entry) => (entry.item === item ? { ...entry, done: !entry.done } : entry)),
    );
  }

  async function choosePhoto(source: "camera" | "library") {
    setPhotoMessage(null);
    try {
      const permissionResult =
        source === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        setPhotoMessage(
          source === "camera"
            ? "Camera access was not allowed. A photo is optional, so you can still save the scan without one."
            : "Photo access was not allowed. A photo is optional, so you can still save the scan without one.",
        );
        return;
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        quality: 0.7,
      };
      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const type = photoType(asset);

      if (!ALLOWED_PHOTO_TYPES.includes(type)) {
        setPhotoMessage("Choose a JPEG, PNG, or WebP photo.");
        return;
      }
      if (asset.fileSize !== undefined && asset.fileSize > MAX_PHOTO_BYTES) {
        setPhotoMessage("Photo must be 5 MB or smaller.");
        return;
      }

      setPhoto({
        uri: asset.uri,
        name: photoName(asset, type),
        type,
        file: asset.file,
      });
    } catch (error) {
      console.warn("Could not choose a photo", error);
      setPhotoMessage("Could not open the photo picker. A photo is optional, so you can still save the scan.");
    }
  }

  /** Returns true when uploaded. queueLater is true when the failure may succeed on a later attempt. */
  async function uploadPhoto(
    scanId: string,
    selected: PhotoUpload,
  ): Promise<{ uploaded: boolean; queueLater: boolean }> {
    if (!token) return { uploaded: false, queueLater: false };
    try {
      await uploadScanPhotoApi(token, scanId, selected);
      setPhotoStatus("uploaded");
      setPhotoError(null);
      return { uploaded: true, queueLater: false };
    } catch (error) {
      const status = statusOf(error);
      console.warn(`Could not upload scan photo (status ${status})`, error);
      if (status === 401) return { uploaded: false, queueLater: false };
      setPhotoStatus("failed");
      setPhotoError(messageOf(error, "The photo could not be uploaded."));
      const permanent = status >= 400 && status < 500 && status !== 408 && status !== 429;
      return { uploaded: false, queueLater: !permanent };
    }
  }

  async function saveOffline(scanSynced: boolean) {
    if (!draft) return;
    try {
      await queueScan({
        scan_id: draft.scanId,
        qr_token: draft.qrToken,
        scanned_at: draft.scannedAt,
        checklist,
        note: note.trim() ? note.trim() : null,
        photo,
        scanSynced,
      });
      if (scanSynced) {
        setPhotoStatus("pending");
      } else {
        setPendingConfirmation(true);
        setPhotoStatus(photo ? "pending" : "none");
      }
      setStep("confirm");
      if (!scanSynced && (await checkOnline())) {
        void syncNow();
      }
    } catch (error) {
      console.warn("Could not save the scan on this device", error);
      setSubmitError("Could not save this scan on this device. Your details are still here. Try again.");
      if (scanSynced) {
        setPhotoStatus("failed");
        setPhotoError("The photo could not be saved for a later upload.");
        setStep("confirm");
      }
    }
  }

  async function submit() {
    if (!draft || !token || submitLocked.current) return;
    submitLocked.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      if (!(await checkOnline())) {
        await saveOffline(false);
        return;
      }

      const scan = await createScanApi(token, {
        scan_id: draft.scanId,
        qr_token: draft.qrToken,
        scanned_at: draft.scannedAt,
        checklist,
        note: note.trim() ? note.trim() : null,
      });

      void queryClient.invalidateQueries({ queryKey: ["my-rooms"] });
      setSavedScan(scan);

      if (photo) {
        const result = await uploadPhoto(scan.id, photo);
        if (!result.uploaded && result.queueLater) {
          await saveOffline(true);
          return;
        }
      } else {
        setPhotoStatus(scan.photo_path ? "uploaded" : "none");
      }
      setStep("confirm");
    } catch (error) {
      const status = statusOf(error);
      console.warn(`Could not save scan (status ${status})`, error);
      if (status === 401) return;
      if (status === 404 || status === 403) {
        setRejectedCode(true);
        setSubmitError(
          status === 404 ? "This QR code is not valid." : messageOf(error, "This room is not assigned to you"),
        );
      } else if (status === 0 || status >= 500) {
        await saveOffline(false);
      } else {
        setSubmitError(messageOf(error, "Could not save the scan. Try again."));
      }
    } finally {
      submitLocked.current = false;
      setSubmitting(false);
    }
  }

  async function retryPhoto() {
    if (!savedScan || !photo || photoRetrying) return;
    setPhotoRetrying(true);
    try {
      const result = await uploadPhoto(savedScan.id, photo);
      if (!result.uploaded && result.queueLater && draft) {
        await saveOffline(true);
      }
    } finally {
      setPhotoRetrying(false);
    }
  }

  useEffect(() => {
    if (step !== "confirm" || !draft) return;
    const queued = queuedItems.find((item) => item.scan_id === draft.scanId);

    if (pendingConfirmation) {
      if (!queued) {
        setPendingConfirmation(false);
        setSyncFailure(null);
        setPhotoStatus((current) => (current === "pending" ? "uploaded" : current));
      } else if (queued.status === "failed") {
        setSyncFailure(queued.failureMessage ?? "The server rejected this scan.");
      } else {
        setSyncFailure(null);
      }
      return;
    }

    if (photoStatus === "pending") {
      if (!queued) {
        setPhotoStatus("uploaded");
      } else if (queued.status === "failed") {
        setPhotoStatus("failed");
        setPhotoError(queued.failureMessage);
      }
    }
  }, [draft, pendingConfirmation, photoStatus, queuedItems, step]);

  const header = (title: string, subtitle: string) => (
    <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
      <Text style={styles.eyebrow}>Cleaning Plan</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );

  if (step === "confirm" && (savedScan || pendingConfirmation)) {
    return (
      <ScanConfirmScreen
        scan={pendingConfirmation ? null : savedScan}
        pendingSync={pendingConfirmation}
        syncFailure={syncFailure}
        qrToken={draft?.qrToken}
        scannedAt={draft?.scannedAt}
        note={note.trim() ? note.trim() : null}
        checklist={checklist}
        photoStatus={photoStatus}
        photoError={photoError}
        photoRetrying={photoRetrying}
        onRetryPhoto={() => void retryPhoto()}
        onScanAnother={resetToScan}
        onViewRooms={() => {
          resetToScan();
          navigation.navigate("Rooms");
        }}
      />
    );
  }

  if (step === "details" && draft) {
    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          {header("Cleaning details", "Checklist, note, and photo are optional.")}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Scanned code</Text>
            <Text style={styles.token} numberOfLines={1}>
              {draft.qrToken}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Checklist</Text>
            {checklist.map((entry) => (
              <Pressable
                key={entry.item}
                onPress={() => toggleChecklist(entry.item)}
                disabled={submitting}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: entry.done }}
                style={styles.checkRow}
              >
                <View style={[styles.checkbox, entry.done && styles.checkboxChecked]}>
                  {entry.done ? <Text style={styles.checkboxMark}>✓</Text> : null}
                </View>
                <Text style={styles.checkLabel}>{entry.item}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.sectionTitle}>Note</Text>
              <Text style={styles.counter}>
                {note.length}/{NOTE_LIMIT}
              </Text>
            </View>
            <TextInput
              style={styles.note}
              value={note}
              onChangeText={setNote}
              placeholder="Add a note about this cleaning"
              placeholderTextColor={colors.muted}
              multiline
              maxLength={NOTE_LIMIT}
              editable={!submitting}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Photo</Text>
            {photo ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: photo.uri }} style={styles.preview} accessibilityLabel="Selected photo" />
                <Pressable
                  onPress={() => setPhoto(null)}
                  disabled={submitting}
                  accessibilityRole="button"
                  style={styles.removePhoto}
                >
                  <Text style={styles.removePhotoText}>Remove photo</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.hint}>Attach a photo of the cleaned room if you want.</Text>
            )}
            <View style={styles.photoButtons}>
              <View style={styles.photoButton}>
                <AppButton
                  label="Take photo"
                  variant="secondary"
                  onPress={() => void choosePhoto("camera")}
                  disabled={submitting}
                />
              </View>
              <View style={styles.photoButton}>
                <AppButton
                  label="Choose photo"
                  variant="secondary"
                  onPress={() => void choosePhoto("library")}
                  disabled={submitting}
                />
              </View>
            </View>
            {photoMessage ? <FormMessage kind="error" message={photoMessage} /> : null}
          </View>

          {submitError ? (
            <View style={styles.section}>
              <FormMessage kind="error" message={submitError} />
            </View>
          ) : null}

          <View style={styles.actions}>
            {rejectedCode ? (
              <AppButton label="Scan again" onPress={resetToScan} />
            ) : (
              <AppButton
                label={submitError ? "Retry" : "Save scan"}
                onPress={() => void submit()}
                loading={submitting}
                disabled={submitting}
              />
            )}
            {!rejectedCode ? (
              <AppButton
                label="Cancel and scan again"
                variant="secondary"
                onPress={resetToScan}
                disabled={submitting}
              />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const cameraAllowed = permission?.granted === true;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {header("Scan QR", "Point the camera at the QR code on the room.")}

        <View style={styles.cameraCard}>
          {permission === null ? (
            <View style={styles.cameraMessage}>
              <Text style={styles.hint}>Checking camera permission…</Text>
            </View>
          ) : cameraAllowed ? (
            <View style={styles.cameraFrame}>
              {isFocused ? (
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={({ data }) => beginDetails(data)}
                />
              ) : null}
              <View style={styles.scanTarget} pointerEvents="none" />
            </View>
          ) : (
            <View style={styles.cameraMessage}>
              <Text style={styles.sectionTitle}>
                {permission.canAskAgain ? "Camera access is needed" : "Camera access is blocked"}
              </Text>
              <Text style={[styles.hint, styles.centerText]}>
                Cleaning Plan uses the camera to read the QR code on each room. You can also enter the code below.
              </Text>
              {permission.canAskAgain ? (
                <AppButton label="Allow camera" onPress={() => void requestPermission()} />
              ) : Platform.OS !== "web" ? (
                <AppButton
                  label="Open settings"
                  onPress={() => {
                    void Linking.openSettings().catch((error) => {
                      console.warn("Could not open settings", error);
                    });
                  }}
                />
              ) : (
                <Text style={[styles.hint, styles.centerText]}>
                  Allow camera access for this site in your browser settings, then reload the page.
                </Text>
              )}
            </View>
          )}
        </View>

        {queuedItems.length > 0 ? (
          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.sectionTitle}>Offline scans</Text>
              <Text style={styles.counter}>
                {isOnline ? (isSyncing ? "Syncing…" : "Online") : "Offline"}
              </Text>
            </View>
            <Text style={styles.hint}>
              {pendingCount > 0
                ? `${pendingCount} ${pendingCount === 1 ? "scan is" : "scans are"} waiting to sync. They sync automatically when the connection is available.`
                : "No scans are waiting to sync."}
            </Text>
            {queuedItems.map((item: QueuedScan) => (
              <View key={item.scan_id} style={styles.queueItem}>
                <Text style={styles.queueTitle} numberOfLines={1}>
                  {item.qr_token}
                </Text>
                <Text style={styles.hint}>
                  {new Date(item.scanned_at).toLocaleString()} ·{" "}
                  {item.status === "failed"
                    ? `Not synced: ${item.failureMessage ?? "The server rejected this scan."}`
                    : item.scanSynced
                      ? "Scan saved, photo pending sync"
                      : "Pending sync"}
                </Text>
                {item.status === "failed" ? (
                  <View style={styles.photoButtons}>
                    <View style={styles.photoButton}>
                      <AppButton label="Retry" variant="secondary" onPress={() => void retryFailed(item.scan_id)} />
                    </View>
                    <View style={styles.photoButton}>
                      <AppButton label="Remove" variant="secondary" onPress={() => void removeQueued(item.scan_id)} />
                    </View>
                  </View>
                ) : null}
              </View>
            ))}
            {pendingCount > 0 ? (
              <AppButton
                label="Sync now"
                variant="secondary"
                onPress={() => void syncNow()}
                loading={isSyncing}
                disabled={isSyncing || !isOnline}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Enter code manually</Text>
          <Text style={styles.hint}>Use this if the camera cannot read the code.</Text>
          <TextInput
            style={styles.manualInput}
            value={manualToken}
            onChangeText={setManualToken}
            placeholder="Room QR code"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={() => beginDetails(manualToken)}
            accessibilityLabel="Room QR code"
          />
          <AppButton
            label="Continue"
            onPress={() => beginDetails(manualToken)}
            disabled={!manualToken.trim()}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: authColors.page,
  },
  content: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: authColors.navy,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  eyebrow: {
    color: authColors.headerText,
    fontSize: 13,
    fontWeight: "600",
  },
  title: {
    marginTop: 4,
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    marginTop: 4,
    color: authColors.headerText,
    fontSize: 14,
  },
  cameraCard: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 12,
  },
  cameraFrame: {
    height: 300,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: authColors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  scanTarget: {
    width: 190,
    height: 190,
    borderWidth: 3,
    borderColor: "#ffffff",
    borderRadius: 18,
  },
  cameraMessage: {
    padding: 16,
    gap: 12,
    alignItems: "stretch",
  },
  card: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: colors.surfaceRaised,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  token: {
    color: authColors.navy,
    fontSize: 14,
  },
  hint: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  centerText: {
    textAlign: "center",
  },
  manualInput: {
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: authColors.field,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: authColors.fieldBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceRaised,
  },
  checkboxChecked: {
    backgroundColor: authColors.blue,
    borderColor: authColors.blue,
  },
  checkboxMark: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  checkLabel: {
    fontSize: 15,
    color: colors.ink,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  counter: {
    color: colors.muted,
    fontSize: 12,
  },
  note: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: authColors.field,
  },
  previewWrap: {
    gap: 8,
  },
  preview: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: authColors.page,
  },
  removePhoto: {
    alignSelf: "flex-start",
  },
  removePhotoText: {
    color: colors.danger,
    fontWeight: "700",
    fontSize: 14,
  },
  photoButtons: {
    flexDirection: "row",
    gap: 10,
  },
  photoButton: {
    flex: 1,
  },
  queueItem: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
    gap: 6,
  },
  queueTitle: {
    color: authColors.navy,
    fontSize: 14,
    fontWeight: "700",
  },
  actions: {
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
});
