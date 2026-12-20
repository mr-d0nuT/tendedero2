chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: "hang-link", title: "Hang link on clothesline", contexts: ["link"], targetUrlPatterns: ["http://*/*", "https://*/*"] });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "hang-link" || !info.linkUrl || !/^https?:\/\//i.test(info.linkUrl)) return;
  try {
    const url = new URL(info.linkUrl);
    const response = await chrome.runtime.sendNativeMessage("app.tendedero.capture", {
      title: url.hostname, url: url.href
    });
    if (!response?.ok) throw new Error(response?.error || "Save failed");
    await chrome.action.setBadgeText({ text: "✓", tabId: tab.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#000000", tabId: tab.id });
    await chrome.action.setTitle({ title: "Link hung on clothesline", tabId: tab.id });
  } catch (error) {
    await chrome.action.setBadgeText({ text: "!", tabId: tab.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#000000", tabId: tab.id });
    await chrome.action.setTitle({ title: "Connect Chrome in the app workspace, then try again." , tabId: tab.id });
  }
});
