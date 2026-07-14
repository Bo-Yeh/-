# 晾晾好｜洗衣天氣助理

可安裝的 Web / PWA 原型，提供即時洗衣建議、晾乾時間估算與瀏覽器通知。

## 啟動

在此資料夾使用任一靜態網站伺服器開啟 `index.html`。例如已安裝 Python 時：

```powershell
python -m http.server 8080
```

再瀏覽 `http://localhost:8080`。以 `http://localhost` 或 HTTPS 開啟，才能正常使用瀏覽器定位與通知權限。

## 功能範圍

- 使用瀏覽器定位取得即時天氣與未來六小時降雨機率；使用者拒絕定位時改採台北市。
- 依衣物厚度、晾曬位置、脫水程度、溫度、濕度、風速、降雨機率估算晾乾時間。
- 洗衣完成與預估乾燥完成的瀏覽器通知。
- 晾衣期間每 30 分鐘更新一次天氣資料並重新計算畫面建議。
- Service Worker、離線 App Shell 與 Web Push 接收器；手機可加入主畫面使用。

## 已知限制

這是純前端 MVP。頁面或瀏覽器被完全關閉時，`setTimeout` 型提醒無法保證觸發；目前 Service Worker 已能接收 Web Push，但仍需後端排程、使用者帳號和 VAPID 訂閱管理，才能可靠地送出雨前收衣通知。

天氣資料使用 [Open-Meteo](https://open-meteo.com/)，正式上線前應確認服務條款、用量與備援資料來源。

## 正式部署

這個專案是靜態網站，可直接部署到 Vercel、Cloudflare Pages 或 GitHub Pages。正式發佈時請確認：

- 站點使用 HTTPS，否則定位與通知權限可能受限。
- 服務網址可正確載入 `manifest.webmanifest`、`service-worker.js` 與 `/icons/*`。
- 若要啟用 Web Push，需後端提供 VAPID 公鑰與訂閱管理 API。

### 建議流程

1. 將此資料夾推送到 GitHub 或其它 Git 儲存庫。
2. 在 Vercel 或 Cloudflare Pages 中建立專案，根目錄選擇此資料夾。
3. 設定自訂網域，完成 HTTPS。
4. 於手機瀏覽器測試「加入主畫面」與離線載入。

完整產品、部署與測試規劃請見 [PRODUCT_PLAN.md](PRODUCT_PLAN.md)。
