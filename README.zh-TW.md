# YT-clip

[<kbd>&nbsp;English README&nbsp;</kbd>](./README.md)

**幫 YouTube 剪重點，分享直接看重點片段。**

YT-clip 是一個繁體中文、手機優先的 YouTube 重點片段分享工具。免註冊、免下載，選好起點、終點與倍速，就能把連結分享給家人朋友。

這裡的「剪片段」是設定原始影片的播放區間，**不會產生或匯出新的影片檔案**。影片仍由 YouTube 官方播放器播放。

[立即使用 YT-clip](https://yt-clip.kylelu.com) · [關於 YT-clip](https://yt-clip.kylelu.com/about)

![YT-clip 使用流程：貼上連結、拉出重點片段與倍速、分享到 LINE 或複製連結、收件人打開直接觀看，以及嵌入受限防呆與關於頁](./docs/images/yt-clip-user-journey-zh.png)

## 為什麼會有 YT-clip？

你曾經看過很棒的 YouTube 影片，原本想分享給家人朋友，卻因為片長太長怕對方懶得看，最後停在想想而已嗎？

YT-clip 的起點，是看到法師談論 AI 短劇的精彩片段。在 Threads 上，很多人想轉傳給長輩，卻苦於沒有精華版；先下載再剪輯，又有點麻煩。

其實很多好內容值得被看見，缺的只是一個能「快速劃重點」的工具。於是有了 YT-clip，希望讓分享好內容變得更輕鬆，也幫大家省下時間。

## 如何使用

1. **貼上影片連結**：支援 YouTube 一般影片、`youtu.be` 短網址與 Shorts。
2. **選好片段**：輸入起訖時間、帶入目前播放位置，或拖曳範圍滑桿。
3. **設定長度與倍速**：可用快速鍵設定片段長度，再選擇播放器支援的倍速。
4. **預覽片段**：確認要分享的範圍。
5. **分享連結**：使用「分享」開啟系統分享選單，或「分享到 LINE」選擇對象；朋友開啟後，按播放鍵觀看。不支援系統分享時，會改為複製網址。

收件人不需要註冊，也不需要重新設定時間。片段設定都在連結裡，換裝置或瀏覽器也能還原。

## 主要功能

- **彈性時間輸入**：支援秒數、`mm:ss` 與 `hh:mm:ss`；取得影片長度後檢查終點是否超出片長。
- **拖曳選取範圍**：放開起點滑桿後預覽新起點；放開終點滑桿後預覽終點前幾秒。
- **片段長度快速鍵**：10 秒、30 秒、1 分鐘、3 分鐘、5 分鐘、10 分鐘。
- **倍速分享**：預設 1×，選單只提供播放器回報支援的 1× 及以上速度；畫面顯示播放器回報的實際倍速。
- **指定區間播放與重播**：使用官方 API 的起訖設定，不只跳回起點。
- **複製提示與備案**：複製結果會跳出提示；複製失敗時仍可手動選取網址。
- **中英文切換**：右上角地球圖示切換語言；英文網址帶 `?lang=en`，分享時保留。
- **深淺色切換**：首次跟隨系統，右上角太陽／月亮圖示切換；僅手動外觀偏好儲存在此裝置。
- **原始影片連結**：可回到 YouTube 從指定起點觀看。

## 分享連結範例

目前範例片段為 **12:30–17:30、2 倍速**：

```text
https://yt-clip.kylelu.com/?v=lN8VK0qzKGw&s=750&e=1050&r=2
```

| 參數                    | 說明                            |
| ----------------------- | ------------------------------- |
| `v`                     | YouTube 影片 ID                 |
| `s`                     | 起點，單位為秒                  |
| `e`                     | 終點，單位為秒                  |
| `r`                     | 偏好倍速，例如 `1.5` 或 `2`     |
| `edit=1`                | 以編輯畫面開啟片段              |
| `lang=en`               | 使用英文介面；省略時為繁體中文  |
| `openExternalBrowser=1` | LINE 外部瀏覽器版連結使用的參數 |

片段設定與語言不依賴 `localStorage`，也不需要登入或資料庫；`localStorage` 僅用於手動外觀偏好。

## 播放與使用限制

- **不自動播放**：收件人需要主動按播放鍵；手機及 LINE 內建瀏覽器的播放行為可能不同。
- **倍速以播放器為準**：網站會嘗試套用分享者設定的速度，但能否套用取決於播放器與開啟環境，使用者仍可自行調整原生控制項。
- **尊重 YouTube 限制**：不下載、代理或重傳影片，也不繞過禁止嵌入、地區或其他觀看限制。
- **原片備案只帶起點**：回到 YouTube 觀看時，不會套用終點或倍速。
- **不是熱門片段分析工具**：範圍滑桿上的波形僅為裝飾，不代表觀看次數或熱門播放位置；官方 IFrame API 不提供這些資料。
- **LINE 外開仍需實機確認**：外部瀏覽器版會附加 `openExternalBrowser=1`；iPhone LINE 內播放、外開與 iPhone Safari 的完整驗收仍待實測，不以桌面測試代替。
- **純靜態網站與選配分享縮圖層**：LINE 等平台爬蟲通常不執行 JavaScript；只部署在純 GitHub Pages 時，同一份靜態 HTML 無法依 `?v=` 提供不同縮圖。官方站點 `yt-clip.kylelu.com` 透過本儲存庫內附的選配 [Cloudflare Worker](edge/cloudflare-worker/) 在邊緣節點改寫 `<head>` 的 Open Graph 標籤（含該影片縮圖與片段摘要）；若你只 fork 到 GitHub Pages，核心功能依然 100% 獨立可用。

若播放器回報 `101`／`150`，表示影片不允許嵌入；`153` 則涉及來源識別／Referer，不代表片主禁止嵌入。無法播放時，可使用原始影片連結。

## 技術與本機開發

本專案採用 React、TypeScript、TanStack Router、Vite 與 Tailwind CSS，影片播放使用 YouTube 官方 IFrame Player API。應用為完全獨立的純靜態前端，不需要後端服務、登入、資料庫、付費 API 或執行時 AI。

在專案目錄安裝依賴並啟動開發環境：

```sh
bun install
bun run dev
```

執行測試：

```sh
bun run test --maxWorkers=2
```

官方文件：

- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [LINE：以外部瀏覽器開啟網址](https://developers.line.biz/en/docs/line-login/using-line-url-scheme/#opening-a-url-in-an-external-browser)

## 開源、隱私與安全

本專案程式碼採用 [MIT 授權](LICENSE)。授權不涵蓋 YouTube 影片、縮圖或其他第三方內容；分享者仍須尊重原作者與 YouTube 規範。

- 網址欄僅接受白名單 YouTube 網域及合法影片 ID，不提供任意網址轉址或嵌入。沒有 AI 模型，因此輸入文字不會被當成 AI 指令執行。
- 本工具沒有帳號或片段資料庫；分享網址本身會公開影片 ID、起訖及倍速，**持有網址的人都能查看**，不要把網址當成私密存取控制。
- 播放器與縮圖來自 YouTube，字型來自 Google Fonts；瀏覽器會向這些服務傳送網路請求，可能涉及 IP、來源與其 Cookie 規則。靜態網站不等於完全沒有第三方資料處理。
- 公開的聯絡信箱、網域及 Git 提交作者資訊可被任何人讀取；實際部署的存取日誌與分析也取決於託管主機設定。

### 部署方式（GitHub Pages 與自行託管）

執行 `bun run build` 會將純靜態網站輸出到 `dist/`，並自動產生 `about/index.html`（確保直接開啟或重新整理 `/about` 回傳 HTTP 200）、`404.html`、`.nojekyll` 與 `CNAME`。

本儲存庫已內建 GitHub Actions 工作流程（[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)），每次推送到 `main` 時會自動執行型別檢查、測試、建置並部署到 GitHub Pages。

- **使用自訂網域（`yt-clip.kylelu.com`）**：透過 `public/CNAME` 以根路徑 `/` 運作。請在 DNS 將 `yt-clip` 的 `CNAME` 記錄指向 `kkylelu.github.io`，並在 GitHub Repo 的 **Settings → Pages** 將 Source 設為 **GitHub Actions**、勾選 **Enforce HTTPS**。
- **選配：LINE／社群分享影片縮圖（Cloudflare Worker）**：若自訂網域使用 Cloudflare DNS，可選擇部署 [`edge/cloudflare-worker/`](edge/cloudflare-worker/README.md) 並開啟 Proxy（橘色雲朵），讓分享連結在 LINE、Threads 等平台自動顯示對應影片縮圖與片段時間，不需任何資料庫或伺服器狀態。
- **Fork 或改用子路徑部署**（例如 `https://<user>.github.io/yt-clip/`）：請移除或修改 `public/CNAME`，並調整 Vite `base`、TanStack Router `basepath` 及頁面中的 canonical／OG 網址。

## 回饋與分享

如果覺得好用，歡迎分享給朋友；有任何建議或想法，也歡迎來信：

**[support@kylelu.com](mailto:support@kylelu.com)**
