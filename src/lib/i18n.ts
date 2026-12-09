// Interface text for both languages. Chinese is the default; `?lang=en` selects English.
// Changing strings are whole sentences per language, so each label stays one text node.

export type Lang = "zh" | "en";
/** The only value the `lang` URL param keeps; anything else means the default (Chinese). */
export type LangSearch = { lang?: "en" | undefined };

export function readLang(raw: { lang?: unknown }): Lang {
  return raw.lang === "en" ? "en" : "zh";
}

export function langSearch(raw: { lang?: unknown }): LangSearch {
  return readLang(raw) === "en" ? { lang: "en" } : {};
}

const zh = {
  htmlLang: "zh-Hant-TW",
  switchLangLabel: "EN",
  switchLangAria: "Switch to English",
  toggleTheme: "切換深淺色",
  switchToDark: "切換深色模式",
  switchToLight: "切換淺色模式",
  brandHome: "YT-clip 首頁",
  about: "關於 YT-clip",
  aboutOnShare: "關於 YT-Clip",
  notFoundTitle: "找不到這個頁面",
  notFoundBody: "這個頁面不存在或已移動，請回首頁重新開始。",
  pageErrorTitle: "頁面無法載入",
  pageErrorBody: "發生了暫時的問題，請重試或回首頁。",
  tryAgain: "重試",

  meta: {
    homeTitle: "YouTube 重點片段分享｜YT-clip",
    homeDescription:
      "免註冊、免下載，打開按播放就能看 YouTube 重點片段，接下來換你劃重點分享給好友。",
    aboutTitle: "關於 YT-clip｜YouTube 片段分享",
    aboutDescription:
      "YT-clip 是一個簡單的小工具：把 YouTube 影片的重點片段和倍速做成網址，讓忙碌的朋友直接看重點。",
  },

  // Player
  playerNotLoaded: "播放器沒有載入",
  playerLoading: "播放器載入中…",
  watchOnYouTube: (time: string | null) => `前往 YouTube 觀看${time ? `（${time}）` : ""}`,
  error153Title: "播放器沒有收到本頁的來源識別（錯誤 153）",
  error153Body:
    "YouTube 需要知道是哪個網頁在嵌入影片（Referer）。這是開啟方式或瀏覽器設定造成的，不是影片擁有者禁止嵌入。",
  error100Title: "找不到這支影片",
  error100Body: "影片可能已被移除或設為私人。",
  error2Title: "影片參數無效",
  error2Body: "請確認連結中的影片 ID 是否正確。",
  error5Title: "播放器發生錯誤",
  error5Body: "這個瀏覽器目前無法播放此內容，請重新整理或改到 YouTube 觀看。",
  errorOtherTitle: (code: number) => `播放器回報錯誤（代碼 ${code}）`,
  errorOtherBody: "請改到 YouTube 觀看原片。",
  blockedTitle: "此影片限制外部嵌入",
  blockedBody: (code: number) => `YouTube 回報這支影片只能在 YouTube 播放（錯誤 ${code}）。`,
  blockedHint: "點下方直接跳到指定時間觀看。",
  startsAt: (time: string) => `${time} 起點`,
  blockedNote: "跳到 YouTube 只會帶起點，不會帶終點，也不會帶倍速。",
  pageUrl: (https: boolean) =>
    `本頁網址：${https ? "是 HTTPS（符合要求）" : "不是 HTTPS，請改用 https:// 網址開啟"}`,
  referrerNote: "本頁已要求瀏覽器傳送來源；若仍出現，可能是 App 內建瀏覽器擋掉了。",
  lineNote: "在 LINE 內發生時，請用瀏覽器開啟這個連結。",
  loadFailedTitle: "播放器無法載入",
  loadFailedBody: "可能是網路或瀏覽器擋住了 YouTube，仍可到 YouTube 觀看原片。",
  rateWaiting: (preferred: string) => `偏好 ${preferred}，實際速度待播放器回報`,
  rateApplied: (actual: string) => `實際速度 ${actual}（已套用）`,
  rateSet: (preferred: string) => `目前影片倍速設定為 ${preferred}，你可以自行調整`,
  rateUnsupported: (preferred: string, actual: string) =>
    `這支影片不支援 ${preferred}，實際速度 ${actual}`,
  ratePending: (preferred: string, actual: string) =>
    `偏好 ${preferred}，目前 ${actual}，播放後會再套用並確認`,
  rateNotApplied: (preferred: string, actual: string) =>
    `實際速度 ${actual}（偏好 ${preferred} 未套用，可用播放器的齒輪調整）`,
  videoLength: (time: string) => `片長 ${time}`,
  dragStart: "拖曳設定起點",
  dragEnd: "拖曳設定終點",

  // Editor
  urlError: "這不是可辨識的 YouTube 連結。請貼上 watch、youtu.be 或 Shorts 網址。",
  startFormatError: "起點格式不對，請用秒數、mm:ss 或 hh:mm:ss。",
  endFormatError: "終點格式不對，請用秒數、mm:ss 或 hh:mm:ss。",
  endOrderError: "終點必須晚於起點。",
  endBeyondError: (duration: string) => `終點超出影片長度（片長 ${duration}）。`,
  notReadyForTime: "播放器還沒準備好，請先載入影片並播放到想要的位置。",
  noVideoLeft: "起點之後已經沒有影片可播了，請先把起點往前調。",
  endAtVideoEnd: (time: string) => `影片不夠長，終點已設在片尾 ${time}。`,
  endSet: (time: string, length: string) => `終點已設為 ${time}（起點後 ${length}）。`,
  playFromStart: (time: string) =>
    `從新的起點 ${time} 開始播放。如果沒有自己開始，請按播放器上的播放鍵。`,
  playEndPreview: (time: string) =>
    `播放終點 ${time} 前的幾秒，確認結尾。如果沒有自己開始，請按播放器上的播放鍵。`,
  clipLoaded: "已載入整段片段。如果沒有自己開始，請按播放器上的播放鍵。",
  notReady: "播放器還沒準備好，請稍候再試。",
  linkCopied: "已複製影片連結！",
  shareFailed: "無法自動分享，請手動選取網址複製",
  pasteHint: "請在輸入框長按貼上網址",
  urlLabel: "YouTube 影片網址",
  urlPlaceholder: "貼上 YouTube 影片網址...",
  homeTitle: "幫 Youtube 剪重點",
  homeSubtitle: "免註冊、免下載・線上直接看重點片段",
  steps: ["貼上連結", "剪好片段", "分享出去"] as readonly [string, string, string],
  pasteAndStart: "一鍵貼上並開始",
  tags: ["劃重點", "省時間", "好上手"] as readonly string[],
  trySample: "先用範例影片試玩看看",
  clipFallback: "片段",
  pasteNew: "貼上新的網址",
  rangeSection: "片段起點與終點",
  setStart: "設為起點",
  setStartTitle: "把目前播放位置設為起點",
  start: "起點",
  end: "終點",
  setEnd: "設為終點",
  setEndTitle: "把目前播放位置設為終點",
  sliderPending: "播放器回報片長後可拖曳",
  lengthGroup: "從起點算起的片段長度",
  hintNoStart: "先設起點，再點長度。箭頭可帶入目前播放位置。",
  hintDrag: "直接拖曳要剪輯的片段，或是選好開頭片段後，直接選要剪成多久的影片。",
  rateGroup: "預設倍速",
  preview: "預覽",
  share: "分享",
  shareLine: "分享到 LINE",
  manualShare: "分享網址（手動選取複製）",
  needRange: "設好有效的起點和終點，就能預覽和分享。",
  watchOriginal: "觀看原始影片",
  previewRecipient: "預覽收件人畫面",

  // Recipient page
  replayLoaded: "已重新載入整段片段。如果沒有自己開始，請按播放器上的播放鍵。",
  replayNotReady: "播放器還沒準備好，請稍候再試，或直接按播放器上的播放鍵。",
  rateRequested: (rate: string) => `已再要求播放器套用 ${rate}，請以回報的實際速度為準。`,
  externalCopied: "已複製外部瀏覽器連結！",
  clipCopied: "已複製片段連結！",
  copyFailed: "無法自動複製，請手動選取網址",
  copyLink: "複製連結",
  clipSettings: "片段設定",
  sharedClipHeading: "分享的 YouTube 片段",
  highlightLabel: "這次分享的重點片段",
  preferredRate: (rate: string) => `偏好倍速 ${rate}`,
  noAutoplay: "影片不會自動播放，請點擊播放鍵開始。",
  currentRate: (rate: string) => `目前是 ${rate}`,
  rateUnconfirmed: (rate: string) => `${rate} 尚未確認`,
  reapplyRate: (rate: string) => `再套用 ${rate}`,
  endBeyondNotice: (end: string, duration: string) =>
    `設定的終點 ${end} 超過片長 ${duration}，會播到影片結束為止。`,
  replay: "重播片段",
  replayAria: "從起點重播片段",
  originalNote: (time: string) => `從這裡點開原始影片，會從 ${time} 開始播放，但不套用倍速。`,
  clipThis: "我也要剪這段 Youtube 影片",
  clipNew: "剪新影片",
  manualCopy: "可手動複製的網址",

  // About page
  backHome: "回首頁",
  aboutTag: "免登入 · 免安裝",
  aboutParagraphs: [
    "你曾經看過很棒的 YouTube 影片，原本想分享給家人朋友，卻因為片長太長怕對方懶得看，最後停在想想而已嗎？",
    "試試用 YT-clip 剪個片段吧！",
    "這是來自我看到法師討論 AI 短劇的 Youtube 影片，在 Threads 上有很多人想轉傳 Line 給長輩，卻苦於沒有精華版，要先下載再剪輯又有點麻煩。",
    "其實很多好內容值得被看見，缺的只是一個能「快速劃重點」的工具。於是有了 YT-clip，不需要註冊或安裝 App，線上拉好時間就能分享。",
    "希望這個小工具能幫你省下時間。如果覺得好用，歡迎推薦給身邊的人！",
    "YT-clip 是採用 MIT 授權的開源專案，原始碼已公開在 GitHub 上。無論是想研究、取用程式碼，或有任何建議，都非常歡迎。",
  ] as readonly string[],
  githubSource: "GitHub 原始碼",
  feedback: "分享建議",
  aboutFooter: "願生活有你的分享更美好",
};

export type Dictionary = typeof zh;

const en: Dictionary = {
  htmlLang: "en",
  switchLangLabel: "中文",
  switchLangAria: "切換為中文",
  toggleTheme: "Toggle color theme",
  switchToDark: "Switch to dark mode",
  switchToLight: "Switch to light mode",
  brandHome: "YT-clip home",
  about: "About YT-clip",
  aboutOnShare: "About YT-clip",
  notFoundTitle: "Page not found",
  notFoundBody: "This page doesn't exist or has been moved. Head home to start again.",
  pageErrorTitle: "This page didn't load",
  pageErrorBody: "Something went wrong. Try again or head back home.",
  tryAgain: "Try again",

  meta: {
    homeTitle: "Share YouTube Highlights | YT-clip",
    homeDescription:
      "No sign-up, no download. Open the link and press play to watch the highlight of a YouTube video, then clip and share your own.",
    aboutTitle: "About YT-clip | Share YouTube Highlights",
    aboutDescription:
      "YT-clip is a small tool that turns the highlight of a YouTube video, with a playback speed, into a link busy friends can watch right away.",
  },

  playerNotLoaded: "The player did not load",
  playerLoading: "Loading player…",
  watchOnYouTube: (time) => `Watch on YouTube${time ? ` (${time})` : ""}`,
  error153Title: "The player did not receive this page's identity (error 153)",
  error153Body:
    "YouTube needs to know which page is embedding the video (the Referer). This comes from how the page was opened or from browser settings, not from the video owner blocking embeds.",
  error100Title: "Video not found",
  error100Body: "The video may have been removed or made private.",
  error2Title: "Invalid video",
  error2Body: "Please check that the video ID in the link is correct.",
  error5Title: "The player ran into an error",
  error5Body: "This browser cannot play this content right now. Reload, or watch on YouTube.",
  errorOtherTitle: (code) => `The player reported an error (code ${code})`,
  errorOtherBody: "Please watch the original on YouTube.",
  blockedTitle: "This video can't be embedded",
  blockedBody: (code) => `YouTube says this video can only be played on YouTube (error ${code}).`,
  blockedHint: "Tap below to jump straight to the chosen time.",
  startsAt: (time) => `Starts at ${time}`,
  blockedNote: "The YouTube link keeps only the start time, not the end or the speed.",
  pageUrl: (https) =>
    `Page address: ${https ? "HTTPS (as required)" : "not HTTPS; open it with an https:// address"}`,
  referrerNote:
    "This page already asks the browser to send its origin. If the error remains, an in-app browser may be blocking it.",
  lineNote: "If this happens inside LINE, open the link in an external browser instead.",
  loadFailedTitle: "The player could not load",
  loadFailedBody:
    "Your network or browser may be blocking YouTube. You can still watch the original on YouTube.",
  rateWaiting: (preferred) => `Preferred ${preferred}; waiting for the player to report its speed`,
  rateApplied: (actual) => `Playing at ${actual} (applied)`,
  rateSet: (preferred) => `Speed is set to ${preferred}; you can change it yourself`,
  rateUnsupported: (preferred, actual) =>
    `This video doesn't support ${preferred}; playing at ${actual}`,
  ratePending: (preferred, actual) =>
    `Preferred ${preferred}, now ${actual}; it will be applied and checked after you press play`,
  rateNotApplied: (preferred, actual) =>
    `Playing at ${actual} (${preferred} was not applied; use the player's gear menu)`,
  videoLength: (time) => `Length ${time}`,
  dragStart: "Drag to set the start",
  dragEnd: "Drag to set the end",

  urlError: "This isn't a YouTube link we recognise. Paste a watch, youtu.be or Shorts link.",
  startFormatError: "The start isn't valid. Use seconds, mm:ss or hh:mm:ss.",
  endFormatError: "The end isn't valid. Use seconds, mm:ss or hh:mm:ss.",
  endOrderError: "The end must be later than the start.",
  endBeyondError: (duration) => `The end is past the video's length (${duration}).`,
  notReadyForTime: "The player isn't ready yet. Load the video and play to the spot you want.",
  noVideoLeft: "There is no video left after the start. Move the start earlier first.",
  endAtVideoEnd: (time) => `The video is too short, so the end is set to its last second, ${time}.`,
  endSet: (time, length) => `End set to ${time} (${length} after the start).`,
  playFromStart: (time) =>
    `Playing from the new start, ${time}. If it doesn't start, press play on the player.`,
  playEndPreview: (time) =>
    `Playing the few seconds before the end, ${time}, so you can check the cut. If it doesn't start, press play on the player.`,
  clipLoaded: "The whole clip is loaded. If it doesn't start, press play on the player.",
  notReady: "The player isn't ready yet. Please try again in a moment.",
  linkCopied: "Link copied!",
  shareFailed: "Couldn't share automatically. Select the link and copy it.",
  pasteHint: "Long-press the field to paste a link",
  urlLabel: "YouTube video link",
  urlPlaceholder: "Paste a YouTube link...",
  homeTitle: "Clip YouTube Videos Online",
  homeSubtitle: "No sign-up or download · Share just the highlight",
  steps: ["Paste link", "Set clip", "Share"],
  pasteAndStart: "Paste and start",
  tags: ["Highlights", "Save time", "Easy"],
  trySample: "Try it with a sample video",
  clipFallback: "Clip",
  pasteNew: "Paste a new link",
  rangeSection: "Clip start and end",
  setStart: "Set as start",
  setStartTitle: "Use the current playback position as the start",
  start: "Start",
  end: "End",
  setEnd: "Set as end",
  setEndTitle: "Use the current playback position as the end",
  sliderPending: "Drag here once the player reports the length",
  lengthGroup: "Clip length from the start",
  hintNoStart: "Set a start, then pick a length. The arrows take the current playback position.",
  hintDrag: "Drag the part you want to clip, or set the start and then pick how long it should be.",
  rateGroup: "Default speed",
  preview: "Preview",
  share: "Share",
  shareLine: "Share to LINE",
  manualShare: "Share link (select and copy)",
  needRange: "Set a valid start and end to preview and share.",
  watchOriginal: "Original video",
  previewRecipient: "Recipient view",

  replayLoaded: "The whole clip is loaded again. If it doesn't start, press play on the player.",
  replayNotReady: "The player isn't ready yet. Try again in a moment, or press play on the player.",
  rateRequested: (rate) => `Asked the player for ${rate} again. Trust the speed it reports.`,
  externalCopied: "External browser link copied!",
  clipCopied: "Clip link copied!",
  copyFailed: "Couldn't copy automatically. Select the link yourself.",
  copyLink: "Copy link",
  clipSettings: "Clip settings",
  sharedClipHeading: "A shared YouTube clip",
  highlightLabel: "The highlight shared with you",
  preferredRate: (rate) => `Preferred speed ${rate}`,
  noAutoplay: "The video won't start by itself. Press play to begin.",
  currentRate: (rate) => `Now at ${rate}`,
  rateUnconfirmed: (rate) => `${rate} not confirmed yet`,
  reapplyRate: (rate) => `Apply ${rate}`,
  endBeyondNotice: (end, duration) =>
    `The end, ${end}, is past the video's length, ${duration}, so it plays to the end of the video.`,
  replay: "Replay",
  replayAria: "Replay the clip from its start",
  originalNote: (time) => `The original video opens at ${time}, without the speed setting.`,
  clipThis: "Clip this YouTube video",
  clipNew: "Clip a new video",
  manualCopy: "Link to copy by hand",

  backHome: "Home",
  aboutTag: "No sign-up · No install",
  aboutParagraphs: [
    "Have you ever found a great YouTube video you wanted to share with family or friends, but it was so long you worried they wouldn't watch it, so you never sent it?",
    "Try clipping a segment with YT-clip!",
    "The idea came from a YouTube talk in which a Buddhist teacher discussed AI short dramas. On Threads, many people wanted to forward it to their elders on LINE, but there was no highlight version, and downloading the video to edit it was a hassle.",
    "Plenty of good content deserves to be seen. What was missing was a tool for quickly marking the highlight. So YT-clip was made: no sign-up, no app to install, just set the times online and share.",
    "I hope this little tool saves you time. If you find it useful, please recommend it to the people around you!",
    "YT-clip is an open-source project under the MIT license, and its source code is public on GitHub. Whether you want to study it, reuse the code or share a suggestion, you are very welcome.",
  ],
  githubSource: "GitHub source",
  feedback: "Feedback",
  aboutFooter: "May your sharing make life a little better",
};

export const dictionaries: Record<Lang, Dictionary> = { zh, en };
