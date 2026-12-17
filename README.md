# 島嶼天氣圖 — 台灣天氣變化網站 v2（GitHub 部署版）

以**互動地圖＋時間軸播放**為核心的台灣天氣網站，純靜態、無外部 JS 依賴，可直接部署 GitHub Pages。

## 功能
- SVG 台灣地圖：22 縣市（含澎湖、金門、馬祖 inset），依溫度／降雨機率／風速／濕度圖層著色，點選看詳情
- 時間軸：未來 72 小時逐時滑桿與播放動畫，地圖、排行、卡片同步變化
- 即時資料：Open-Meteo Forecast API（免金鑰，`timezone=Asia/Taipei`），一次抓 22 縣市 current/hourly/daily；API 失敗時顯示清楚標示的示範備援資料
- 縣市詳情：自動文字摘要（回暖／降溫、降雨、溫差）、穿著／雨具／防曬／出行指數、72 小時曲線、14 天趨勢圖與表格
- 儀表板交叉分析：KPI、地區×天氣型態矩陣（點格子篩選）、地區平均溫、型態分布、多條件篩選排序、最多 4 縣市比較
- 行程天氣清單：選縣市＋日期，分享連結以 URL hash 編碼，開啟直接在網頁顯示；列印／下載為輔助；草稿存 localStorage
- 後台 `admin.html`：登入／登出、用戶 CRUD（關注縣市、通知偏好、email 防重複）、統計圖表、CSV 匯出
- 真實照片：Wikimedia Commons 遠端載入（`Special:FilePath`，寬度 1200px），部署包不含本地圖片檔，授權見 `CREDITS.md`

## 本機預覽
```bash
cd taiwan-weather-deploy && python3 -m http.server 8000
# 開 http://localhost:8000
```

## 圖片載入方式
本部署版僅含 UTF-8 文字檔（HTML/CSS/JS/Markdown），不含二進位圖片。縣市卡片、詳情、hero 與 `og:image` 皆直接載入 Wikimedia Commons 真實照片（`https://commons.wikimedia.org/wiki/Special:FilePath/<檔名>?width=1200`），作者與授權標註保留於 `CREDITS.md`。

## GitHub Pages 部署
1. 建立 GitHub repo，把本資料夾內容推上 `main` 分支。
2. Repo → Settings → Pages → Source 選 `main` / root。
3. 分享網址為 `https://<帳號>.github.io/<repo>/`，後台為 `.../admin.html`。

## 示範帳號（僅供示範）
- 帳號：`changtingxie@gmail.com`
- 密碼：由網站擁有者保管（不在 README 列出；但程式碼為公開，請勿與其他重要帳號共用）

## 重要限制
- GitHub Pages 只有靜態託管、無伺服器後端／資料庫：後台登入與用戶 CRUD 為 **localStorage demo**，只存在該瀏覽器、不跨裝置、不具安全性。**公開 repo 不可放真實密碼或真實用戶資料。**
- 天氣為 Open-Meteo 模式預報，正式警特報以中央氣象署（https://www.cwa.gov.tw/）為準；穿著／出行建議為規則產生，僅供參考。

## 接真實後端（Supabase）
1. 建立 Supabase 專案，啟用 Auth（Email 登入）建立管理員帳號。
2. 建表並啟用 RLS：
```sql
create table public.users (
  id uuid primary key default gen_random_uuid(),
  name text, email text unique, phone text, county text, region text,
  notify text, trips int default 0, status text default '啟用',
  created_at date default current_date
);
alter table public.users enable row level security;
create policy "admin only" on public.users
  for all using (auth.role() = 'authenticated');
```
3. 把專案 URL 與 anon key 填入 `js/data.js` 的 `window.CONFIG`，並將 `js/admin.js` 的 localStorage CRUD 改為 Supabase JS client 查詢（anon key 可公開，安全性靠 RLS；切勿放 service_role key）。
