/* ============================================================
   苗床面積計算器 — 主程式
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    'use strict';

    /* ---------- 設定 ---------- */
    const SCALE_MIN = 0.25;   // px per cm
    const SCALE_MAX = 20;
    const SCALE_STEP = 0.5;
    const LABEL_MIN_PX = 50;  // 圖形超過這個寬/高才顯示尺寸標籤

    let scale = 2;            // 目前比例尺：1 cm = ? px

    /* ---------- DOM ---------- */
    const $ = (id) => document.getElementById(id);

    const bedLengthInput  = $('bed-length');
    const bedWidthInput   = $('bed-width');
    const tileLengthInput = $('tile-length');
    const tileWidthInput  = $('tile-width');

    const bedAreaOut  = $('bed-area');
    const tileAreaOut = $('tile-area');
    const fitOut      = $('fit-count');
    const fitLabel    = $('fit-label');
    const fitUnit     = $('fit-unit');

    const autoSwitch    = $('auto-length-switch');
    const tileLengthWrap = $('tile-length-wrapper');

    const canvas  = $('plot-canvas');
    const surface = $('plot-surface');
    const bed     = $('bed');
    const tile    = $('tile');
    const bedDimV  = $('bed-dim-v');
    const bedDimH  = $('bed-dim-h');
    const tileDimV = $('tile-dim-v');
    const tileDimH = $('tile-dim-h');

    const zoomInBtn  = $('zoom-in');
    const zoomOutBtn = $('zoom-out');
    const scaleOut   = $('scale-readout');

    /* ---------- Tooltip（自動模式時提示長度為算出來的）---------- */
    const tileLengthTip = new bootstrap.Tooltip(tileLengthWrap, {
        title: '自動模式下，長度由苗床面積 ÷ 材料寬度算出',
        trigger: 'hover focus',
        placement: 'top'
    });
    tileLengthTip.disable();

    /* ---------- 工具 ---------- */
    const num = (el) => {
        const v = parseFloat(el.value);
        return Number.isFinite(v) && v > 0 ? v : 0;
    };
    const fmt = (n, d = 2) => n.toLocaleString(undefined, { maximumFractionDigits: d });

    /* ---------- 主流程 ---------- */
    function render() {

        // 1. 苗床
        const bedLength = num(bedLengthInput);
        const bedWidth  = num(bedWidthInput);
        const bedArea   = bedLength * bedWidth;

        // 2. 材料寬度
        const tileWidth = num(tileWidthInput);

        // 3. 材料長度（依模式）
        const isAuto = autoSwitch.checked;
        let tileLength = 0;
        let fitCount = 0;

        if (isAuto) {
            // 自動：算出剛好鋪滿苗床所需的長度
            if (bedArea > 0 && tileWidth > 0) {
                tileLength = bedArea / tileWidth;
                tileLengthInput.value = tileLength.toFixed(2);
                fitCount = 1;
            } else {
                tileLengthInput.value = '';
            }
            fitLabel.textContent = '所需材料長度';
        } else {
            // 手動：算可鋪幾片
            tileLength = num(tileLengthInput);
            if (bedArea > 0 && tileLength * tileWidth > 0) {
                fitCount = Math.floor(bedArea / (tileLength * tileWidth));
            }
            fitLabel.textContent = '理論可鋪片數';
        }

        const tileArea = tileLength * tileWidth;

        // 4. 文字結果
        bedAreaOut.textContent  = fmt(bedArea) + ' cm²';
        tileAreaOut.textContent = fmt(tileArea) + ' cm²';

        if (isAuto) {
            fitOut.textContent = tileLength > 0 ? fmt(tileLength) : '0';
            fitUnit.textContent = 'cm';
        } else {
            fitOut.textContent = fmt(fitCount, 0);
            fitUnit.textContent = '片';
        }

        // 5. 畫圖
        const bedW  = bedLength * scale;
        const bedH  = bedWidth * scale;
        const tileW = tileLength * scale;
        const tileH = tileWidth * scale;

        surface.style.setProperty('--px-per-cm', scale);

        bed.style.width  = bedW + 'px';
        bed.style.height = bedH + 'px';
        tile.style.width  = tileW + 'px';
        tile.style.height = tileH + 'px';

        canvas.classList.toggle('has-plot', bedArea > 0 || tileArea > 0);

        // 6. 尺寸標籤
        bedDimH.textContent  = fmt(bedLength) + ' cm';
        bedDimV.textContent  = fmt(bedWidth) + ' cm';
        tileDimH.textContent = fmt(tileLength) + ' cm';
        tileDimV.textContent = fmt(tileWidth) + ' cm';

        bedDimH.style.display  = bedW  > LABEL_MIN_PX ? 'block' : 'none';
        bedDimV.style.display  = bedH  > LABEL_MIN_PX ? 'block' : 'none';
        tileDimH.style.display = tileW > LABEL_MIN_PX ? 'block' : 'none';
        tileDimV.style.display = tileH > LABEL_MIN_PX ? 'block' : 'none';

        // 7. 比例尺
        scaleOut.textContent = `1 格 = 10 cm ・ ${scale.toFixed(2)} px/cm`;
    }

    /* ---------- 縮放 ---------- */
    function zoom(delta) {
        scale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, scale + delta));
        render();
    }

    zoomInBtn.addEventListener('click', () => zoom(SCALE_STEP));
    zoomOutBtn.addEventListener('click', () => zoom(-SCALE_STEP));

    /* ---------- 模式切換 ---------- */
    autoSwitch.addEventListener('change', () => {
        if (autoSwitch.checked) {
            tileLengthInput.readOnly = true;
            tileLengthTip.enable();
        } else {
            tileLengthInput.readOnly = false;
            tileLengthTip.disable();
            tileLengthInput.value = '';
        }
        render();
    });

    /* ---------- 輸入監聽 ---------- */
    document.querySelectorAll('input[type="number"]').forEach((input) => {
        input.addEventListener('input', (e) => {
            // 自動模式下，材料長度是算出來的，不該再觸發重算
            if (e.target.id === 'tile-length' && autoSwitch.checked) return;
            render();
        });
    });

    /* ---------- 起始 ---------- */
    render();
});
