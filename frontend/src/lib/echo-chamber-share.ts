import {
  buildEchoChamberShareUrl,
  echoChamberShareBody,
  echoChamberShareCaption,
  echoChamberShareCardPath,
  echoChamberShareTitle,
  type EchoChamberShareSnapshot,
} from "@/lib/echo-chamber";

const cardCache = new Map<string, File>();

function canShare(data: ShareData): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare !== "function") return !data.files?.length;
  try {
    return navigator.canShare(data);
  } catch {
    return false;
  }
}

function browserCanAttachImage(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.canShare !== "function") return false;
  try {
    const file = new File([new Uint8Array([137, 80, 78, 71])], "khatinews-card.png", {
      type: "image/png",
    });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

async function loadShareCardFile(snapshot: EchoChamberShareSnapshot): Promise<File | null> {
  const path = echoChamberShareCardPath(snapshot);
  const cached = cardCache.get(path);
  if (cached) return cached;
  const response = await fetch(path, { credentials: "same-origin" });
  if (!response.ok) return null;
  const blob = await response.blob();
  if (blob.size === 0 || (blob.type && !blob.type.startsWith("image/"))) return null;
  const file = new File([blob], "khatinews-echo-chamber.png", { type: blob.type || "image/png" });
  cardCache.set(path, file);
  return file;
}

export async function sendEchoChamberShare(
  snapshot: EchoChamberShareSnapshot,
): Promise<"shared" | "aborted" | "failed"> {
  const pageUrl = buildEchoChamberShareUrl(snapshot);
  const title = echoChamberShareTitle(snapshot);
  const text = echoChamberShareBody(snapshot);
  const caption = echoChamberShareCaption(snapshot, pageUrl);

  if (browserCanAttachImage()) {
    const file = await loadShareCardFile(snapshot);
    const payload: ShareData = { files: file ? [file] : [], title, text: caption };
    if (file && canShare(payload)) {
      try {
        await navigator.share(payload);
        return "shared";
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return "aborted";
      }
    }
  }

  const urlPayload: ShareData = {
    title,
    text: text && text !== title ? text : title,
    url: pageUrl,
  };
  if (canShare(urlPayload)) {
    try {
      await navigator.share(urlPayload);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "aborted";
    }
  }

  return "failed";
}
