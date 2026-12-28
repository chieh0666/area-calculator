# 苗床面積計算器（Area Calculator）

一個輕量的園藝規劃小工具，幫你在鋪設木屑、草皮、抑草席或踏石前，先量好苗床與材料尺寸，直接透過等比例方格紙預覽實際大小與排列方式。

> 線上體驗：**https://chieh0666.github.io/area-calculator/**

## 主要功能

- **多單位面積換算**：輸入苗床與材料長寬（cm），即時顯示 `cm²`，並同步換算為 `m²` 與台灣常用的 `坪`。
- **手動模式（片數與排列規劃）**：
  - 計算**整塊可排片數（不裁切）**與行列配置（如 `橫向 2 × 縱向 2`）。
  - 自動檢查轉向 90° 是否能排入更多片，若更佳會主動提示並支援**一鍵轉向**。
  - 同步提供**鋪滿至少需購片數**（無條件進位）與**面積理論比**，方便採購估算。
- **自動模式（反推材料長度）**：開啟開關後，依「苗床面積 ÷ 材料寬度」自動算出鋪滿所需的材料總長度（滿 100 cm 時同步顯示公尺數）。
- **等比例方格紙畫布**：
  - 即時繪製苗床、鋪設材料示範與整塊排列虛線預覽，苗床與材料尺寸標籤分置內外側避免重疊。
  - 支援多段縮放（`0.25`～`20 px/cm`）、**一鍵符合畫面**與 `Ctrl / Cmd + 滾輪` 縮放，並隨縮放比例自動調整格距（`1 / 10 / 20 / 50 cm`）。
- **自動保存**：透過 `localStorage` 記住上次輸入的尺寸與模式，並提供一鍵清空。

## 檔案架構

```text
area-calculator/
├── index.html   # 頁面結構與表單、畫布配置
├── style.css    # 園藝紙質主題、動態方格紙與響應式樣式
├── script.js    # 面積計算、排列最佳化、縮放控制與狀態保存
└── README.md    # 專案說明
```

## 本地執行

本專案為純靜態前端網頁，無需安裝套件或建置步驟：

1. 直接用瀏覽器開啟 `index.html`，或
2. 在專案目錄啟動任意靜態伺服器：

```bash
python3 -m http.server 8000
```

接著在瀏覽器開啟 `http://localhost:8000` 即可使用。

## 使用技術

- HTML5 / CSS3 / Vanilla JavaScript
- [Bootstrap 5.3](https://getbootstrap.com/) & [Bootstrap Icons](https://icons.getbootstrap.com/)
- Google Fonts（`Fraunces`、`Noto Sans TC`）

## 作者

- X (Twitter): [@chieh0666](https://x.com/chieh0666)
- Instagram: [@chieh0666](https://www.instagram.com/chieh0666/)
- Medium: [@chieh0666](https://medium.com/@chieh0666)
