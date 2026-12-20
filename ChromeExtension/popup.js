async function hangCurrentPage() {
  const heading = document.getElementById("heading");
  const status = document.getElementById("status");
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url || !/^https?:\/\//i.test(tab.url)) {
      throw new Error("Open a regular web page and try again. Chrome internal pages and local files cannot be captured here.");
    }
    document.getElementById("title").textContent = tab.title || new URL(tab.url).hostname;
    const videoFrame = await findVisibleVideo(tab.id);
    const screenshotURL = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const screenshot = videoFrame ? await cropScreenshot(screenshotURL, videoFrame) : screenshotURL;
    const response = await chrome.runtime.sendNativeMessage("app.tendedero.capture", {
      url: tab.url,
      title: tab.title || new URL(tab.url).hostname,
      screenshot: screenshot.replace(/^data:image\/png;base64,/, "")
    });
    if (!response?.ok) throw new Error(response?.error || "Could not save this page. Please try again.");
    heading.textContent = "Hung on the line.";
    status.textContent = videoFrame
      ? "Saved the visible video player. Click the card on your clothesline to return to this page."
      : "Sent locally to your Mac. The app imports it within a second — click the card to return.";
    await chrome.action.setBadgeText({ text: "✓", tabId: tab.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#000000", tabId: tab.id });
  } catch (error) {
    heading.textContent = "One more step.";
    const nativeFailure = /native|host|access.*forbidden/i.test(error.message || "");
    status.textContent = nativeFailure
      ? "Open the app workspace → Connect Chrome → install the native host, then try again."
      : error.message || "Could not save this page. Please try again.";
    status.classList.add("error");
  }
}

async function findVisibleVideo(tabId) {
  try {
    const [execution] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const candidates = [...document.querySelectorAll("video")].map((video) => {
          const rect = video.getBoundingClientRect();
          const style = getComputedStyle(video);
          const left = Math.max(0, rect.left);
          const top = Math.max(0, rect.top);
          const right = Math.min(window.innerWidth, rect.right);
          const bottom = Math.min(window.innerHeight, rect.bottom);
          const width = Math.max(0, right - left);
          const height = Math.max(0, bottom - top);
          const visible = style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0;
          return { left, top, width, height, area: visible ? width * height : 0 };
        }).filter((item) => item.width >= 240 && item.height >= 135);
        const best = candidates.sort((a, b) => b.area - a.area)[0];
        if (!best) return null;
        return { ...best, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight };
      }
    });
    return execution?.result || null;
  } catch (_) {
    return null;
  }
}

async function cropScreenshot(dataURL, frame) {
  const blob = await (await fetch(dataURL)).blob();
  const image = await createImageBitmap(blob);
  const scaleX = image.width / Math.max(frame.viewportWidth, 1);
  const scaleY = image.height / Math.max(frame.viewportHeight, 1);
  const sourceX = Math.max(0, Math.round(frame.left * scaleX));
  const sourceY = Math.max(0, Math.round(frame.top * scaleY));
  const sourceWidth = Math.min(image.width - sourceX, Math.round(frame.width * scaleX));
  const sourceHeight = Math.min(image.height - sourceY, Math.round(frame.height * scaleY));
  if (sourceWidth < 240 || sourceHeight < 135) return dataURL;
  const canvas = document.createElement("canvas");
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  canvas.getContext("2d").drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, sourceWidth, sourceHeight);
  return canvas.toDataURL("image/png");
}
hangCurrentPage();
