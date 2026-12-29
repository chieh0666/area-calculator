/* ============================================================
   苗床面積計算器 — 主程式
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';

    /* ---------- 設定 ---------- */
    const ZOOM_LEVELS      = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 20];
    const SCALE_MIN        = ZOOM_LEVELS[0];
    const SCALE_MAX        = ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
    const DEFAULT_SCALE    = 2;           // 預設比例尺：1 cm = 2 px
    const PING_CM2         = 33057.85;    // 1 坪 ≈ 3.305785 m²
    const SQFT_CM2         = 929.0304;    // 1 sq ft = 929.0304 cm²
    const EPS              = 1e-9;        // 浮點數容差
    const STORAGE_KEY      = 'area-calculator-state-v1';
    const STORAGE_LANG_KEY = 'area-calculator-lang-v1';
    const CONTACT_EMAIL    = 'jerry970246@gmail.com';

    let scale       = DEFAULT_SCALE;
    let currentLang = 'zh-TW';

    /* ---------- 多語系字典（中 / 英 / 日 / 韓）---------- */
    const I18N = {
        'zh-TW': {
            pageTitle: '苗床面積計算器 — 園藝規劃工具',
            eyebrow: '園藝規劃',
            siteTitle: '苗床面積計算器',
            siteTagline: '量好苗床，算出要鋪多少木屑、草皮或踏石。方格紙直接呈現實際比例大小。',
            bedPanelTitle: '苗床尺寸',
            resetLabel: '清空',
            resetTitle: '清空所有數值',
            lengthLabel: '長 (cm)',
            widthLabel: '寬 (cm)',
            bedAreaLabel: '苗床面積',
            tilePanelTitle: '鋪設材料',
            autoSwitchLabel: '自動算出鋪滿苗床所需的長度',
            autoHint: '自動模式下，長度由「苗床面積 ÷ 材料寬度」算出',
            tileAreaLabel: '材料面積',
            fitLabelManual: '整塊可排片數（不裁切）',
            fitLabelAuto: '鋪滿所需材料長度',
            pieceUnit: '片',
            pieceSuffix: ' 片',
            fitDetailGrid: (cols, rows) => `橫向 ${cols} × 縱向 ${rows} 排列`,
            fitDetailTooBig: '材料單邊大於苗床，無法整塊放入',
            fitDetailMeters: (m) => `約 ${m} 公尺`,
            rotateTip: (rot, extra) => `轉向 90° 可排 ${rot} 片（多 ${extra} 片）`,
            swapBtnLabel: '轉向 90°',
            coverLabel: '鋪滿至少需購',
            ratioLabel: '面積理論比',
            legendBed: '苗床',
            legendTile: '鋪設材料',
            scaleReadout: (minor, s) => `1 格 = ${minor} cm ・ ${s} px/cm`,
            zoomFitLabel: '符合畫面',
            zoomFitTitle: '自動縮放符合畫面',
            zoomOutLabel: '縮小',
            zoomInLabel: '放大',
            plotEmptyText: '輸入尺寸，苗床就會長在方格紙上',
            footerContactLabel: '問題回報或建議：',
            mailtoSubject: '苗床面積計算器 回報與建議',
            footerNote: '播種前先量一次，省下一趟園藝行。',
            areaAltUnit: 'ping',
            pingUnit: '坪'
        },
        en: {
            pageTitle: 'Seedbed Area Calculator — Garden Planning Tool',
            eyebrow: 'GARDEN PLANNING',
            siteTitle: 'Seedbed Area Calculator',
            siteTagline: 'Measure your seedbed to estimate mulch, turf, or stepping stones. See real proportions directly on graph paper.',
            bedPanelTitle: 'Seedbed Size',
            resetLabel: 'Reset',
            resetTitle: 'Clear all values',
            lengthLabel: 'Length (cm)',
            widthLabel: 'Width (cm)',
            bedAreaLabel: 'Seedbed Area',
            tilePanelTitle: 'Paving Material',
            autoSwitchLabel: 'Auto-calculate length needed to cover the bed',
            autoHint: 'In auto mode, length = seedbed area ÷ material width',
            tileAreaLabel: 'Material Area',
            fitLabelManual: 'Whole Pieces Fit (No Cutting)',
            fitLabelAuto: 'Required Material Length',
            pieceUnit: 'pcs',
            pieceSuffix: ' pcs',
            fitDetailGrid: (cols, rows) => `${cols} across × ${rows} down`,
            fitDetailTooBig: 'Material exceeds bed size — no whole piece fits',
            fitDetailMeters: (m) => `≈ ${m} m`,
            rotateTip: (rot, extra) => `Rotate 90° to fit ${rot} pcs (+${extra})`,
            swapBtnLabel: 'Rotate 90°',
            coverLabel: 'Min. to Cover',
            ratioLabel: 'Area Ratio',
            legendBed: 'Seedbed',
            legendTile: 'Material',
            scaleReadout: (minor, s) => `1 grid = ${minor} cm ・ ${s} px/cm`,
            zoomFitLabel: 'Fit to view',
            zoomFitTitle: 'Fit to view',
            zoomOutLabel: 'Zoom out',
            zoomInLabel: 'Zoom in',
            plotEmptyText: 'Enter dimensions to draw your seedbed on the grid',
            footerContactLabel: 'Feedback or bug reports:',
            mailtoSubject: 'Seedbed Area Calculator Feedback',
            footerNote: 'Measure once before sowing, save a trip to the garden center.',
            areaAltUnit: 'sqft'
        },
        ja: {
            pageTitle: '苗床面積計算機 — 園芸プランナー',
            eyebrow: '園芸プランニング',
            siteTitle: '苗床面積計算機',
            siteTagline: '苗床を測って、ウッドチップ・芝生・敷石の必要量を計算。方眼紙で実寸比をそのまま確認できます。',
            bedPanelTitle: '苗床のサイズ',
            resetLabel: 'クリア',
            resetTitle: 'すべての数値をクリア',
            lengthLabel: '長さ (cm)',
            widthLabel: '幅 (cm)',
            bedAreaLabel: '苗床の面積',
            tilePanelTitle: '敷設資材',
            autoSwitchLabel: '苗床を覆うのに必要な長さを自動計算',
            autoHint: '自動モードでは「苗床の面積 ÷ 資材の幅」で長さを算出します',
            tileAreaLabel: '資材の面積',
            fitLabelManual: 'カットなしで並べられる枚数',
            fitLabelAuto: '必要な資材の長さ',
            pieceUnit: '枚',
            pieceSuffix: ' 枚',
            fitDetailGrid: (cols, rows) => `横 ${cols} × 縦 ${rows} 列`,
            fitDetailTooBig: '資材の一辺が苗床より大きく、そのまま置けません',
            fitDetailMeters: (m) => `約 ${m} m`,
            rotateTip: (rot, extra) => `90° 回転すると ${rot} 枚配置可能（+${extra} 枚）`,
            swapBtnLabel: '90° 回転',
            coverLabel: '全面敷設の必要数',
            ratioLabel: '面積比（理論値）',
            legendBed: '苗床',
            legendTile: '敷設資材',
            scaleReadout: (minor, s) => `1 マス = ${minor} cm ・ ${s} px/cm`,
            zoomFitLabel: '画面に合わせる',
            zoomFitTitle: '画面に合わせる',
            zoomOutLabel: '縮小',
            zoomInLabel: '拡大',
            plotEmptyText: 'サイズを入力すると、方眼紙に苗床が表示されます',
            footerContactLabel: '不具合報告・ご提案：',
            mailtoSubject: '苗床面積計算機 お問い合わせ・ご提案',
            footerNote: '種まき前にひと測り、園芸店への往復を省こう。',
            areaAltUnit: 'ping',
            pingUnit: '坪'
        },
        ko: {
            pageTitle: '묘상 면적 계산기 — 원예 계획 도구',
            eyebrow: '원예 계획',
            siteTitle: '묘상 면적 계산기',
            siteTagline: '묘상을 측정해 우드칩, 잔디, 디딤돌 필요량을 계산하세요. 모눈종이에서 실제 비율을 바로 확인할 수 있습니다.',
            bedPanelTitle: '묘상 크기',
            resetLabel: '초기화',
            resetTitle: '모든 값 초기화',
            lengthLabel: '길이 (cm)',
            widthLabel: '너비 (cm)',
            bedAreaLabel: '묘상 면적',
            tilePanelTitle: '포장 자재',
            autoSwitchLabel: '묘상을 덮는 데 필요한 길이 자동 계산',
            autoHint: '자동 모드에서는 「묘상 면적 ÷ 자재 너비」로 길이를 계산합니다',
            tileAreaLabel: '자재 면적',
            fitLabelManual: '재단 없이 배치 가능 수량',
            fitLabelAuto: '필요한 자재 길이',
            pieceUnit: '개',
            pieceSuffix: ' 개',
            fitDetailGrid: (cols, rows) => `가로 ${cols} × 세로 ${rows} 배열`,
            fitDetailTooBig: '자재가 묘상보다 커서 통째로 넣을 수 없습니다',
            fitDetailMeters: (m) => `약 ${m} m`,
            rotateTip: (rot, extra) => `90° 회전 시 ${rot}개 배치 가능 (+${extra}개)`,
            swapBtnLabel: '90° 회전',
            coverLabel: '전체 시공 최소 수량',
            ratioLabel: '면적 비율 (이론)',
            legendBed: '묘상',
            legendTile: '포장 자재',
            scaleReadout: (minor, s) => `1칸 = ${minor} cm ・ ${s} px/cm`,
            zoomFitLabel: '화면에 맞추기',
            zoomFitTitle: '화면에 맞추기',
            zoomOutLabel: '축소',
            zoomInLabel: '확대',
            plotEmptyText: '크기를 입력하면 모눈종이에 묘상이 그려집니다',
            footerContactLabel: '오류 제보 및 제안:',
            mailtoSubject: '묘상 면적 계산기 문의 및 제안',
            footerNote: '파종 전 한 번의 측정으로 원예점 발걸음을 줄이세요.',
            areaAltUnit: 'ping',
            pingUnit: '평'
        }
    };

    /* ---------- DOM ---------- */
    const $ = (id) => document.getElementById(id);

    const langButtons     = document.querySelectorAll('.lang-btn[data-lang]');
    const i18nElements    = document.querySelectorAll('[data-i18n]');
    const contactMailLink = $('contact-mail-link');

    const bedLengthInput  = $('bed-length');
    const bedWidthInput   = $('bed-width');
    const tileLengthInput = $('tile-length');
    const tileWidthInput  = $('tile-width');

    const bedAreaOut    = $('bed-area');
    const bedAreaSub    = $('bed-area-sub');
    const tileAreaOut   = $('tile-area');
    const tileAreaSub   = $('tile-area-sub');
    const fitOut        = $('fit-count');
    const fitLabel      = $('fit-label');
    const fitUnit       = $('fit-unit');
    const fitDetail     = $('fit-detail');
    const harvestMeta   = $('harvest-meta');
    const coverCountOut = $('cover-count');
    const ratioCountOut = $('ratio-count');
    const rotateTip     = $('rotate-tip');
    const rotateTipText = $('rotate-tip-text');
    const swapTileBtn   = $('swap-tile-btn');

    const autoSwitch = $('auto-length-switch');
    const autoHint   = $('auto-length-hint');
    const resetBtn   = $('reset-all');

    const canvas   = $('plot-canvas');
    const surface  = $('plot-surface');
    const stage    = $('plot-stage');
    const bed      = $('bed');
    const tileGrid = $('tile-grid');
    const tile     = $('tile');
    const bedDimV  = $('bed-dim-v');
    const bedDimH  = $('bed-dim-h');
    const tileDimV = $('tile-dim-v');
    const tileDimH = $('tile-dim-h');

    const zoomFitBtn = $('zoom-fit');
    const zoomInBtn  = $('zoom-in');
    const zoomOutBtn = $('zoom-out');
    const scaleOut   = $('scale-readout');

    /* ---------- 工具 ---------- */
    const num = (el) => {
        const v = parseFloat(el.value);
        return Number.isFinite(v) && v > 0 ? v : 0;
    };

    const fmt = (n, d = 2) => n.toLocaleString(currentLang, { maximumFractionDigits: d });

    function formatAreaSub(cm2) {
        if (cm2 <= 0) return '';
        const t = I18N[currentLang];
        const m2 = cm2 / 10000;
        const m2Text = `${fmt(m2, m2 < 0.1 ? 3 : 2)} m²`;

        if (t.areaAltUnit === 'sqft') {
            const sqft = cm2 / SQFT_CM2;
            const sqftText = sqft < 0.01 ? '< 0.01 sq ft' : `${fmt(sqft, 2)} sq ft`;
            return `${m2Text} ・ ${sqftText}`;
        }

        const ping = cm2 / PING_CM2;
        const pingText = ping < 0.01 ? `< 0.01 ${t.pingUnit}` : `${fmt(ping, 2)} ${t.pingUnit}`;
        return `${m2Text} ・ ${pingText}`;
    }

    // 依目前縮放決定方格紙格距，避免極小比例下細線糊成一片
    function getGridStepCm(pxPerCm) {
        if (pxPerCm >= 10) return { minor: 1, major: 10 };
        if (pxPerCm >= 1)  return { minor: 10, major: 50 };
        if (pxPerCm >= 0.5) return { minor: 20, major: 100 };
        return { minor: 50, major: 250 };
    }

    function saveState() {
        try {
            const payload = {
                bedLength: bedLengthInput.value,
                bedWidth: bedWidthInput.value,
                tileLength: autoSwitch.checked ? '' : tileLengthInput.value,
                tileWidth: tileWidthInput.value,
                autoMode: autoSwitch.checked
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
            // 無痕模式或停用儲存空間時略過
        }
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const data = JSON.parse(raw);
            if (typeof data.bedLength === 'string') bedLengthInput.value = data.bedLength;
            if (typeof data.bedWidth === 'string')  bedWidthInput.value  = data.bedWidth;
            if (typeof data.tileWidth === 'string') tileWidthInput.value = data.tileWidth;
            if (typeof data.autoMode === 'boolean') autoSwitch.checked   = data.autoMode;
            if (!autoSwitch.checked && typeof data.tileLength === 'string') {
                tileLengthInput.value = data.tileLength;
            }
        } catch {
            // 讀取失敗時保持預設空值
        }
    }

    function loadLanguage() {
        try {
            const saved = localStorage.getItem(STORAGE_LANG_KEY);
            if (saved && Object.prototype.hasOwnProperty.call(I18N, saved)) {
                currentLang = saved;
            }
        } catch {
            // 略過
        }
    }

    function applyLanguage(lang, persist = true) {
        if (!Object.prototype.hasOwnProperty.call(I18N, lang)) return;
        currentLang = lang;

        const t = I18N[currentLang];
        document.documentElement.lang = currentLang;
        document.title = t.pageTitle;

        i18nElements.forEach((el) => {
            const key = el.dataset.i18n;
            if (typeof t[key] === 'string') {
                el.textContent = t[key];
            }
        });

        resetBtn.title = t.resetTitle;
        zoomFitBtn.setAttribute('aria-label', t.zoomFitLabel);
        zoomFitBtn.title = t.zoomFitTitle;
        zoomOutBtn.setAttribute('aria-label', t.zoomOutLabel);
        zoomOutBtn.title = t.zoomOutLabel;
        zoomInBtn.setAttribute('aria-label', t.zoomInLabel);
        zoomInBtn.title = t.zoomInLabel;

        if (contactMailLink) {
            contactMailLink.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t.mailtoSubject)}`;
        }

        langButtons.forEach((btn) => {
            btn.setAttribute('aria-pressed', String(btn.dataset.lang === currentLang));
        });

        if (persist) {
            try {
                localStorage.setItem(STORAGE_LANG_KEY, currentLang);
            } catch {
                // 略過
            }
        }

        render();
    }

    /* ---------- 主流程 ---------- */
    function render() {
        const t = I18N[currentLang];

        // 1. 苗床
        const bedLength = num(bedLengthInput);
        const bedWidth  = num(bedWidthInput);
        const bedArea   = bedLength * bedWidth;

        // 2. 材料寬度與模式狀態
        const tileWidth = num(tileWidthInput);
        const isAuto    = autoSwitch.checked;

        tileLengthInput.readOnly = isAuto;
        autoHint.hidden = !isAuto;

        let tileLength = 0;
        let cols = 0;
        let rows = 0;
        let wholeCount = 0;

        if (isAuto) {
            // 自動模式：算出剛好鋪滿苗床面積所需的材料長度
            if (bedArea > 0 && tileWidth > 0) {
                tileLength = bedArea / tileWidth;
                tileLengthInput.value = String(Number(tileLength.toFixed(2)));
            } else {
                tileLengthInput.value = '';
            }
        } else {
            tileLength = num(tileLengthInput);
        }

        const tileArea = tileLength * tileWidth;

        // 3. 面積文字結果
        bedAreaOut.textContent  = fmt(bedArea) + ' cm²';
        bedAreaSub.textContent  = formatAreaSub(bedArea);
        tileAreaOut.textContent = fmt(tileArea) + ' cm²';
        tileAreaSub.textContent = formatAreaSub(tileArea);

        // 4. 最終結果卡片
        if (isAuto) {
            fitLabel.textContent = t.fitLabelAuto;
            fitOut.textContent   = tileLength > 0 ? fmt(tileLength) : '0';
            fitUnit.textContent  = 'cm';
            fitDetail.textContent = tileLength >= 100
                ? t.fitDetailMeters(fmt(tileLength / 100))
                : '';
            harvestMeta.hidden = true;
            rotateTip.hidden   = true;
        } else {
            fitLabel.textContent = t.fitLabelManual;
            fitUnit.textContent  = t.pieceUnit;
            harvestMeta.hidden   = false;

            if (bedArea > 0 && tileArea > 0) {
                cols = Math.floor(bedLength / tileLength + EPS);
                rows = Math.floor(bedWidth / tileWidth + EPS);
                wholeCount = cols * rows;

                const rotCols  = Math.floor(bedLength / tileWidth + EPS);
                const rotRows  = Math.floor(bedWidth / tileLength + EPS);
                const rotCount = rotCols * rotRows;

                const exactRatio = bedArea / tileArea;
                const coverCount = Math.ceil(exactRatio - EPS);

                fitOut.textContent        = fmt(wholeCount, 0);
                coverCountOut.textContent = fmt(coverCount, 0) + t.pieceSuffix;
                ratioCountOut.textContent = fmt(exactRatio, 2) + t.pieceSuffix;

                fitDetail.textContent = wholeCount > 0
                    ? t.fitDetailGrid(cols, rows)
                    : t.fitDetailTooBig;

                if (rotCount > wholeCount) {
                    rotateTip.hidden = false;
                    rotateTipText.textContent = t.rotateTip(fmt(rotCount, 0), fmt(rotCount - wholeCount, 0));
                } else {
                    rotateTip.hidden = true;
                }
            } else {
                fitOut.textContent        = '0';
                fitDetail.textContent     = '';
                coverCountOut.textContent = '0' + t.pieceSuffix;
                ratioCountOut.textContent = '0' + t.pieceSuffix;
                rotateTip.hidden          = true;
            }
        }

        // 5. 畫布與方格紙比例尺
        const hasBed  = bedArea > 0;
        const hasTile = tileArea > 0;
        const hasPlot = hasBed || hasTile;

        const bedW  = hasBed  ? bedLength * scale : 0;
        const bedH  = hasBed  ? bedWidth * scale  : 0;
        const tileW = hasTile ? tileLength * scale : 0;
        const tileH = hasTile ? tileWidth * scale  : 0;

        const gridStep = getGridStepCm(scale);
        surface.style.setProperty('--grid-minor-px', `${gridStep.minor * scale}px`);
        surface.style.setProperty('--grid-major-px', `${gridStep.major * scale}px`);

        stage.style.width  = Math.max(bedW, tileW) + 'px';
        stage.style.height = Math.max(bedH, tileH) + 'px';

        bed.hidden = !hasBed;
        if (hasBed) {
            bed.style.width  = bedW + 'px';
            bed.style.height = bedH + 'px';
        }

        tile.hidden = !hasTile;
        if (hasTile) {
            tile.style.width  = tileW + 'px';
            tile.style.height = tileH + 'px';
        }

        // 手動模式且可排超過 1 片時，於苗床內顯示整塊排列格線預覽
        const showTileGrid = !isAuto && hasBed && hasTile && wholeCount > 1 && tileW >= 6 && tileH >= 6;
        tileGrid.hidden = !showTileGrid;
        if (showTileGrid) {
            tileGrid.style.setProperty('--tile-w', tileW + 'px');
            tileGrid.style.setProperty('--tile-h', tileH + 'px');
            tileGrid.style.width  = (cols * tileW) + 'px';
            tileGrid.style.height = (rows * tileH) + 'px';
        }

        canvas.classList.toggle('has-plot', hasPlot);

        // 6. 尺寸標籤（苗床放外側、材料放內側，確保互不重疊）
        bedDimH.textContent  = fmt(bedLength) + ' cm';
        bedDimV.textContent  = fmt(bedWidth) + ' cm';
        tileDimH.textContent = fmt(tileLength) + ' cm';
        tileDimV.textContent = fmt(tileWidth) + ' cm';

        bedDimH.style.display = hasBed && bedW >= 54 ? 'block' : 'none';
        bedDimV.style.display = hasBed && bedH >= 36 ? 'block' : 'none';

        const showTileH = hasTile && tileW >= 60 && tileH >= 32;
        const showTileV = hasTile && tileH >= 64 && (showTileH ? tileW >= 88 : tileW >= 26);
        tileDimH.style.display = showTileH ? 'block' : 'none';
        tileDimV.style.display = showTileV ? 'block' : 'none';

        // 7. 比例尺讀數與按鈕狀態
        scaleOut.textContent = t.scaleReadout(gridStep.minor, scale.toFixed(2));
        zoomInBtn.disabled   = scale >= SCALE_MAX - EPS;
        zoomOutBtn.disabled  = scale <= SCALE_MIN + EPS;
        zoomFitBtn.disabled  = !hasPlot;

        saveState();
    }

    /* ---------- 縮放 ---------- */
    function stepZoom(direction) {
        if (direction > 0) {
            const next = ZOOM_LEVELS.find((lvl) => lvl > scale + EPS);
            scale = next !== undefined ? next : SCALE_MAX;
        } else {
            const prev = [...ZOOM_LEVELS].reverse().find((lvl) => lvl < scale - EPS);
            scale = prev !== undefined ? prev : SCALE_MIN;
        }
        render();
    }

    function fitToCanvas() {
        const bedLength = num(bedLengthInput);
        const bedWidth  = num(bedWidthInput);
        const bedArea   = bedLength * bedWidth;

        const tileWidth  = num(tileWidthInput);
        const tileLength = autoSwitch.checked
            ? (bedArea > 0 && tileWidth > 0 ? bedArea / tileWidth : 0)
            : num(tileLengthInput);
        const tileArea = tileLength * tileWidth;

        const maxCmW = Math.max(bedArea > 0 ? bedLength : 0, tileArea > 0 ? tileLength : 0);
        const maxCmH = Math.max(bedArea > 0 ? bedWidth : 0, tileArea > 0 ? tileWidth : 0);
        if (maxCmW <= 0 || maxCmH <= 0) return;

        // 扣除 .plot-surface 留白（左 28 + 右 88、上 28 + 下 48）再多留一點緩衝
        const availW = Math.max(120, canvas.clientWidth - 132);
        const availH = Math.max(120, canvas.clientHeight - 92);

        const rawScale = Math.min(availW / maxCmW, availH / maxCmH);
        const clamped  = Math.min(SCALE_MAX, Math.max(SCALE_MIN, rawScale));
        scale = Math.max(SCALE_MIN, Math.floor(clamped * 100) / 100);

        render();
        canvas.scrollTo({ top: 0, left: 0 });
    }

    zoomInBtn.addEventListener('click', () => stepZoom(1));
    zoomOutBtn.addEventListener('click', () => stepZoom(-1));
    zoomFitBtn.addEventListener('click', fitToCanvas);

    // 支援在畫布上按住 Ctrl / Cmd + 滾輪縮放
    canvas.addEventListener('wheel', (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        stepZoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    /* ---------- 語系切換 ---------- */
    langButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            applyLanguage(btn.dataset.lang, true);
        });
    });

    /* ---------- 轉向 90°（交換材料長寬）---------- */
    swapTileBtn.addEventListener('click', () => {
        if (autoSwitch.checked) return;
        const prevLength = tileLengthInput.value;
        tileLengthInput.value = tileWidthInput.value;
        tileWidthInput.value  = prevLength;
        render();
    });

    /* ---------- 清空所有數值 ---------- */
    resetBtn.addEventListener('click', () => {
        bedLengthInput.value  = '';
        bedWidthInput.value   = '';
        tileLengthInput.value = '';
        tileWidthInput.value  = '';
        autoSwitch.checked    = false;
        scale = DEFAULT_SCALE;
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // 略過
        }
        render();
    });

    /* ---------- 模式切換 ---------- */
    autoSwitch.addEventListener('change', () => {
        if (!autoSwitch.checked) {
            tileLengthInput.value = '';
        }
        render();
    });

    /* ---------- 輸入監聽 ---------- */
    document.querySelectorAll('input[type="number"]').forEach((input) => {
        input.addEventListener('input', (e) => {
            if (e.target.id === 'tile-length' && autoSwitch.checked) return;
            render();
        });
    });

    /* ---------- 起始 ---------- */
    loadLanguage();
    loadState();
    applyLanguage(currentLang, false);
});
