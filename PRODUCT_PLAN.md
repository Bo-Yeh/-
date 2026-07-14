# 晾晾好產品與實施計畫

## 目標與版本策略

以一套共用前端提供兩種入口：瀏覽器 Web 版與可安裝到 Android／iPhone 主畫面的 PWA 行動版。第一階段不需要分別維護兩個 UI；使用者從手機瀏覽器「加入主畫面」後，即可像 App 般全螢幕使用。需要上架 App Store／Google Play 時，再以 Capacitor 將同一套前端封裝為原生 App，並改接 FCM/APNs 原生推播。

| 階段 | 交付物 | 成功標準 |
| --- | --- | --- |
| M1：公開測試 | 響應式 Web、PWA 安裝、即時天氣、手動提醒 | 使用者能在手機完成一趟洗衣規劃 |
| M2：帳號與可靠通知 | 登入、洗衣行程雲端同步、Web Push、雨前提醒 | 關閉網站後仍可收到推播 |
| M3：原生 App | iOS / Android 封裝、原生推播、商店素材 | 能提交商店審核並可維護版本 |
| M4：個人化 | 晾乾結果回報、模型校正、多地點 | 預估誤差與通知點擊率持續改善 |

## M1 已實作

- 響應式 Web UI、即時定位／台北備援天氣、衣物條件設定與乾燥估算。
- PWA manifest、離線 App Shell、可安裝圖示與 Service Worker。
- 頁面開啟期間的洗衣完成、收衣提醒；Service Worker 已具備接收正式 Web Push 的處理器。

## 正式架構（M2）

```text
使用者 Web / PWA / 原生 App
           │ HTTPS
           ▼
前端 CDN（Cloudflare Pages 或 Vercel）
           │
           ├── 天氣 API（即時與逐時預報）
           ▼
應用 API / Serverless Functions
   ├── 使用者與洗衣行程資料庫（PostgreSQL）
   ├── 排程器（每 15 分鐘檢查晾衣行程與天氣）
   └── 推播服務（Web Push；原生版 FCM / APNs）
           ▼
手機系統通知
```

建議採用：Cloudflare Pages 部署前端、Supabase（Auth + PostgreSQL + Edge Functions）保存行程與執行排程；天氣供應商需以可商用且具逐時降雨機率的 API 為準。所有 API 金鑰都只放在後端環境變數，絕不放入瀏覽器程式。

## 必要資料模型

| 資料表 | 核心欄位 | 用途 |
| --- | --- | --- |
| `profiles` | `user_id`, `timezone`, `notification_enabled` | 使用者偏好 |
| `laundry_jobs` | `id`, `user_id`, `status`, `started_at`, `hung_at`, `estimated_dry_at`, `lat`, `lon` | 一次洗衣與晾曬行程 |
| `push_subscriptions` | `user_id`, `platform`, `endpoint`, `p256dh`, `auth` | Web Push 或裝置 token |
| `notification_log` | `job_id`, `type`, `sent_at`, `result` | 去重、追蹤與除錯 |

通知類型為 `wash_complete`、`rain_warning`、`dry_estimate_changed`、`ready_to_collect`。排程器必須在資料庫中以類型加行程建立唯一紀錄，避免使用者收到重複推播。

## 部署計畫

1. 建立 Git 儲存庫與 `main`／`staging` 環境；每個 PR 先部署預覽網址。
2. 將此目錄連接 Cloudflare Pages 或 Vercel，設定正式網域與 HTTPS；PWA、定位與 Push 都必須使用 HTTPS。
3. 建立 Supabase 專案、資料表權限（Row Level Security）及後端環境變數。
4. 產生 VAPID 金鑰，後端保管私鑰；前端只使用公開金鑰完成訂閱。
5. 在 staging 以真實 Android、iPhone、桌面瀏覽器各測一次安裝、權限、背景推播與雨警。
6. 確認監控、錯誤追蹤、隱私權政策與資料刪除流程，再切換正式網域。

## 測試策略與驗收

### 自動化

- 單元測試：乾燥時間演算法在高濕、低溫、強風、雨天與不同衣物參數下的邊界值。
- 整合測試：建立行程、更新預報、重算乾燥時間、通知去重與失敗重試。
- E2E：定位拒絕時的台北備援、表單設定、安裝提示、離線重開、通知權限拒絕。

### 手動裝置測試

| 裝置 | 必測項目 |
| --- | --- |
| Android Chrome | 加入主畫面、背景推播、點擊通知回到指定行程 |
| iPhone Safari | 加入主畫面後請求通知、系統通知、定位權限、全螢幕外觀 |
| 桌面 Chrome / Edge / Safari | Web 使用、通知與降級提示 |

驗收條件：天氣載入失敗不會使行程遺失；每個通知只能送達一次；使用者可隨時關閉推播或刪除帳號與位置資料。

## 上線前仍需由產品方提供

- 正式網域與 Cloudflare/Vercel、Supabase 的專案存取權。
- 天氣資料供應商選擇與商用用量預算。
- iOS/Android 上架是否為第一期範圍；若是，需 Apple Developer 與 Google Play Console 帳號。
- 隱私權政策文字、客服信箱與資料保存期限。
