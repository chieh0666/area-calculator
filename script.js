/* ============================================================
   苗床面積計算器 — 主程式
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';

    /* ---------- 設定 ---------- */
    const ZOOM_LEVELS  = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 20];
    const SCALE_MIN    = ZOOM_LEVELS[0];
    const SCALE_MAX    = ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
    const DEFAULT_SCALE = 2;          // 預設比例尺：1 cm = 2 px
    const PING_CM2     = 33057.85;    // 1 坪 ≈ 3.305785 m²
    const EPS          = 1e-9;        // 浮點數容差
    const STORAGE_KEY  = 'area-calculator-state-v1';

    let scale = DEFAULT_SCALE;

    /* ---------- DOM ---------- */
    const $ = (id) => document.getElementById(id);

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

    const fmt = (n, d = 2) => n.toLocaleString(undefined, { maximumFractionDigits: d });

    function formatAreaSub(cm2) {
        if (cm2 <= 0) return '';
        const m2 = cm2 / 10000;
        const ping = cm2 / PING_CM2;
        const m2Text = `${fmt(m2, m2 < 0.1 ? 3 : 2)} m²`;
        const pingText = ping < 0.01 ? '< 0.01 坪' : `${fmt(ping, 2)} 坪`;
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

    /* ---------- 主流程 ---------- */
    function render() {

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
            fitLabel.textContent = '鋪滿所需材料長度';
            fitOut.textContent   = tileLength > 0 ? fmt(tileLength) : '0';
            fitUnit.textContent  = 'cm';
            fitDetail.textContent = tileLength >= 100
                ? `約 ${fmt(tileLength / 100)} 公尺`
                : '';
            harvestMeta.hidden = true;
            rotateTip.hidden   = true;
        } else {
            fitLabel.textContent = '整塊可排片數（不裁切）';
            fitUnit.textContent  = '片';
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
                coverCountOut.textContent = fmt(coverCount, 0) + ' 片';
                ratioCountOut.textContent = fmt(exactRatio, 2) + ' 片';

                fitDetail.textContent = wholeCount > 0
                    ? `橫向 ${cols} × 縱向 ${rows} 排列`
                    : '材料單邊大於苗床，無法整塊放入';

                if (rotCount > wholeCount) {
                    rotateTip.hidden = false;
                    rotateTipText.textContent = `轉向 90° 可排 ${fmt(rotCount, 0)} 片（多 ${fmt(rotCount - wholeCount, 0)} 片）`;
                } else {
                    rotateTip.hidden = true;
                }
            } else {
                fitOut.textContent        = '0';
                fitDetail.textContent     = '';
                coverCountOut.textContent = '0 片';
                ratioCountOut.textContent = '0 片';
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
        scaleOut.textContent = `1 格 = ${gridStep.minor} cm ・ ${scale.toFixed(2)} px/cm`;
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
    loadState();
    render();
});
