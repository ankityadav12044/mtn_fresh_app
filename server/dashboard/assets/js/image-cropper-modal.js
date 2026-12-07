/**
 * Interactive 1:1 Image Cropper & Compressor Modal
 * Enforces 1:1 aspect ratio with interactive crop box
 * Auto-compresses cropped image to 20 KB – 50 KB target range
 */
(function (window, document) {
  "use strict";

  let cropperInstance = null;
  let currentOptions = null;
  let queueState = null;

  // Inject stylesheet
  function injectStyles() {
    if (document.getElementById("cropper-modal-styles")) return;
    const style = document.createElement("style");
    style.id = "cropper-modal-styles";
    style.textContent = `
            #custom-cropper-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100vw;
                height: 100vh;
                background: rgba(15, 23, 42, 0.75);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                z-index: 9999999;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 15px;
                box-sizing: border-box;
                font-family: 'Lato', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            #custom-cropper-modal {
                background: #ffffff;
                width: 100%;
                max-width: 680px;
                border-radius: 16px;
                overflow: hidden;
                box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.4);
                display: flex;
                flex-direction: column;
                animation: cropperModalFadeIn 0.25s ease-out;
            }
            @keyframes cropperModalFadeIn {
                from { opacity: 0; transform: scale(0.95); }
                to { opacity: 1; transform: scale(1); }
            }
            .cropper-modal-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 14px 20px;
                border-bottom: 1px solid #e2e8f0;
                background: #f8fafc;
            }
            .cropper-modal-header h4 {
                margin: 0;
                font-size: 16px;
                font-weight: 700;
                color: #0f172a;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .cropper-modal-header .ratio-badge {
                font-size: 11px;
                background: #005555;
                color: #ffffff;
                padding: 3px 8px;
                border-radius: 20px;
                font-weight: 600;
                letter-spacing: 0.5px;
            }
            .cropper-modal-header .close-btn {
                background: transparent;
                border: none;
                font-size: 24px;
                line-height: 1;
                color: #64748b;
                cursor: pointer;
                transition: color 0.2s;
                padding: 0 4px;
            }
            .cropper-modal-header .close-btn:hover {
                color: #ef4444;
            }
            .cropper-modal-body {
                padding: 16px;
                display: flex;
                flex-direction: column;
                gap: 12px;
                background: #f1f5f9;
            }
            .cropper-viewport-wrapper {
                width: 100%;
                height: 380px;
                background: #0f172a;
                border-radius: 10px;
                overflow: hidden;
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.4);
            }
            .cropper-viewport-wrapper img {
                max-width: 100%;
                max-height: 100%;
                display: block;
            }
            .cropper-toolbar {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                flex-wrap: wrap;
                background: #ffffff;
                padding: 8px 12px;
                border-radius: 10px;
                border: 1px solid #e2e8f0;
            }
            .cropper-tool-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                background: #f8fafc;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                padding: 6px 12px;
                font-size: 13px;
                font-weight: 600;
                color: #334155;
                cursor: pointer;
                transition: all 0.15s;
            }
            .cropper-tool-btn:hover {
                background: #e2e8f0;
                color: #0f172a;
            }
            .cropper-tool-btn i {
                font-size: 14px;
            }
            .cropper-info-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 12px;
                color: #475569;
                padding: 0 4px;
            }
            .cropper-info-bar .target-pill {
                color: #005555;
                font-weight: 700;
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .cropper-modal-footer {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 12px;
                padding: 14px 20px;
                border-top: 1px solid #e2e8f0;
                background: #ffffff;
            }
            .cropper-btn-cancel {
                background: #f1f5f9;
                border: 1px solid #cbd5e1;
                color: #475569;
                font-weight: 600;
                font-size: 14px;
                padding: 9px 18px;
                border-radius: 8px;
                cursor: pointer;
                transition: all 0.2s;
            }
            .cropper-btn-cancel:hover {
                background: #e2e8f0;
                color: #1e293b;
            }
            .cropper-btn-save {
                background: #005555;
                border: 1px solid #005555;
                color: #ffffff;
                font-weight: 700;
                font-size: 14px;
                padding: 9px 22px;
                border-radius: 8px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 7px;
                transition: all 0.2s;
                box-shadow: 0 4px 12px rgba(0, 85, 85, 0.25);
            }
            .cropper-btn-save:hover:not(:disabled) {
                background: #004444;
                box-shadow: 0 6px 16px rgba(0, 85, 85, 0.35);
            }
            .cropper-btn-save:disabled {
                opacity: 0.65;
                cursor: not-allowed;
            }
            .cropper-btn-skip {
                background: transparent;
                border: 1px dashed #94a3b8;
                color: #64748b;
                font-weight: 600;
                font-size: 13px;
                padding: 8px 14px;
                border-radius: 8px;
                cursor: pointer;
                margin-right: auto;
            }
            .cropper-btn-skip:hover {
                border-color: #475569;
                color: #1e293b;
            }
        `;
    document.head.appendChild(style);
  }

  // Inject modal DOM
  function injectModalDOM() {
    if (document.getElementById("custom-cropper-overlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "custom-cropper-overlay";
    overlay.innerHTML = `
            <div id="custom-cropper-modal" role="dialog" aria-modal="true">
                <div class="cropper-modal-header">
                    <h4>
                        <span id="cropper-modal-title">Crop & Set Image</span>
                        <span class="ratio-badge" id="cropper-modal-ratio-badge">1:1 Ratio</span>
                    </h4>
                    <button type="button" class="close-btn" id="cropper-modal-close" title="Close">&times;</button>
                </div>
                <div class="cropper-modal-body">
                    <div class="cropper-viewport-wrapper">
                        <img id="cropper-target-image" src="" alt="Crop image">
                    </div>
                    <div class="cropper-toolbar">
                        <button type="button" class="cropper-tool-btn" id="cropper-btn-rotate-l" title="Rotate Counter-Clockwise">
                            <i class="bi bi-arrow-counterclockwise"></i> Rotate Left
                        </button>
                        <button type="button" class="cropper-tool-btn" id="cropper-btn-rotate-r" title="Rotate Clockwise">
                            <i class="bi bi-arrow-clockwise"></i> Rotate Right
                        </button>
                        <button type="button" class="cropper-tool-btn" id="cropper-btn-zoom-in" title="Zoom In">
                            <i class="bi bi-zoom-in"></i> Zoom In
                        </button>
                        <button type="button" class="cropper-tool-btn" id="cropper-btn-zoom-out" title="Zoom Out">
                            <i class="bi bi-zoom-out"></i> Zoom Out
                        </button>
                        <button type="button" class="cropper-tool-btn" id="cropper-btn-reset" title="Reset View">
                            <i class="bi bi-arrow-repeat"></i> Reset
                        </button>
                    </div>
                    <div class="cropper-info-bar">
                        <span>💡 Drag or zoom image to position within square</span>
                        <span class="target-pill">
                            <i class="bi bi-shield-check"></i> Target: 20 KB – 50 KB
                        </span>
                    </div>
                </div>
                <div class="cropper-modal-footer">
                    <button type="button" class="cropper-btn-skip" id="cropper-btn-skip" style="display:none;">Skip</button>
                    <button type="button" class="cropper-btn-cancel" id="cropper-btn-cancel">Cancel</button>
                    <button type="button" class="cropper-btn-save" id="cropper-btn-save">
                        <i class="bi bi-check2-circle"></i> <span>Crop & Save</span>
                    </button>
                </div>
            </div>
        `;
    document.body.appendChild(overlay);

    // Bind events
    document
      .getElementById("cropper-modal-close")
      .addEventListener("click", closeModal);
    document
      .getElementById("cropper-btn-cancel")
      .addEventListener("click", closeModal);
    document
      .getElementById("cropper-btn-skip")
      .addEventListener("click", handleSkipQueue);
    document
      .getElementById("cropper-btn-save")
      .addEventListener("click", handleSaveCrop);

    document
      .getElementById("cropper-btn-rotate-l")
      .addEventListener("click", () => {
        if (cropperInstance) cropperInstance.rotate(-90);
      });
    document
      .getElementById("cropper-btn-rotate-r")
      .addEventListener("click", () => {
        if (cropperInstance) cropperInstance.rotate(90);
      });
    document
      .getElementById("cropper-btn-zoom-in")
      .addEventListener("click", () => {
        if (cropperInstance) cropperInstance.zoom(0.1);
      });
    document
      .getElementById("cropper-btn-zoom-out")
      .addEventListener("click", () => {
        if (cropperInstance) cropperInstance.zoom(-0.1);
      });
    document
      .getElementById("cropper-btn-reset")
      .addEventListener("click", () => {
        if (cropperInstance) cropperInstance.reset();
      });
  }

  /**
     * Intelligent Compression Engine
    /**
     * Intelligent Compression Engine
     * Maintains crisp HD visual fidelity while dramatically reducing file size
     * Preserves transparency for PNG/WebP images
     */
  function compressCroppedCanvas(canvas, minKB = 20, maxKB = 50) {
    // Detect if source canvas or original file has transparency
    let hasAlpha = false;
    try {
      const ctxTest = canvas.getContext("2d");
      const imgData = ctxTest.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;
      const step = Math.max(1, Math.floor(imgData.length / 40000));
      for (let i = 3; i < imgData.length; i += 4 * step) {
        if (imgData[i] < 250) {
          hasAlpha = true;
          break;
        }
      }
    } catch (e) {
      if (currentOptions && currentOptions.file) {
        const ft = (currentOptions.file.type || "").toLowerCase();
        const fn = (currentOptions.file.name || "").toLowerCase();
        if (
          ft === "image/png" ||
          ft === "image/webp" ||
          fn.endsWith(".png") ||
          fn.endsWith(".webp")
        ) {
          hasAlpha = true;
        }
      }
    }

    const createResizedCanvas = (srcCanvas, maxDim) => {
      const aspect =
        srcCanvas.width && srcCanvas.height
          ? srcCanvas.width / srcCanvas.height
          : 1;
      // Never upscale if source canvas is smaller than maxDim
      const effectiveDim = Math.min(srcCanvas.width, maxDim);
      let targetW, targetH;
      if (aspect >= 1) {
        targetW = effectiveDim;
        targetH = Math.max(1, Math.round(effectiveDim / aspect));
      } else {
        targetH = effectiveDim;
        targetW = Math.max(1, Math.round(effectiveDim * aspect));
      }
      const c = document.createElement("canvas");
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext("2d");
      if (!hasAlpha) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetW, targetH);
      } else {
        ctx.clearRect(0, 0, targetW, targetH);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(srcCanvas, 0, 0, targetW, targetH);
      return c;
    };

    const getByteSize = (dataUrl) => {
      const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, "");
      return Math.round((base64.length * 3) / 4);
    };

    const isWide = canvas.width / canvas.height > 1.3;
    const targetDim =
      (currentOptions && currentOptions.maxDim) || (isWide ? 1920 : 800);
    let workCanvas = createResizedCanvas(canvas, targetDim);

    // Transparent images use webp (or png fallback); opaque images use jpeg
    const mimeType = hasAlpha ? "image/webp" : "image/jpeg";

    // High visual fidelity search: start at 0.94, prioritize crystal clarity
    const qualitySteps = [0.94, 0.9, 0.86, 0.82, 0.78];
    let chosenBase64 = null;
    let chosenBytes = 0;

    // Step 1: Quality search on base canvas (highest quality first)
    for (let q of qualitySteps) {
      let b64 = workCanvas.toDataURL(mimeType, q);
      let bytes = getByteSize(b64);
      let kb = bytes / 1024;

      if (kb <= maxKB) {
        // Found highest quality that fits under maxKB
        chosenBase64 = b64;
        chosenBytes = bytes;
        break;
      }
    }

    // Step 2: If still > maxKB, reduce dimension smoothly while keeping high quality
    if (!chosenBase64) {
      const stepDims =
        currentOptions && currentOptions.maxDim
          ? [Math.round(targetDim * 0.9), Math.round(targetDim * 0.8)]
          : isWide
            ? [1600, 1300]
            : [700, 600];
      for (let dim of stepDims) {
        workCanvas = createResizedCanvas(canvas, dim);
        for (let q of [0.88, 0.84, 0.8]) {
          let b64 = workCanvas.toDataURL(mimeType, q);
          let bytes = getByteSize(b64);
          let kb = bytes / 1024;
          if (kb <= maxKB) {
            chosenBase64 = b64;
            chosenBytes = bytes;
            break;
          }
        }
        if (chosenBase64) break;
      }
    }

    // Final fallback: keep high quality at 0.85
    if (!chosenBase64) {
      chosenBase64 = workCanvas.toDataURL(mimeType, 0.85);
      chosenBytes = getByteSize(chosenBase64);
    }

    const finalKB = (chosenBytes / 1024).toFixed(1);

    let ext = "jpg";
    if (chosenBase64.startsWith("data:image/webp")) {
      ext = "webp";
    } else if (chosenBase64.startsWith("data:image/png")) {
      ext = "png";
    }

    return {
      base64: chosenBase64,
      extension: ext,
      bytes: chosenBytes,
      sizeKB: finalKB,
      width: workCanvas.width,
      height: workCanvas.height,
    };
  }

  // Destroy existing Cropper
  function destroyCropper() {
    if (cropperInstance) {
      try {
        cropperInstance.destroy();
      } catch (e) {}
      cropperInstance = null;
    }
  }

  // Close modal
  function closeModal() {
    destroyCropper();
    const overlay = document.getElementById("custom-cropper-overlay");
    if (overlay) overlay.style.display = "none";

    if (currentOptions && typeof currentOptions.onCancel === "function") {
      currentOptions.onCancel();
    }
    currentOptions = null;
    queueState = null;
  }

  // Handle skip for queue
  function handleSkipQueue() {
    if (!queueState) {
      closeModal();
      return;
    }
    destroyCropper();
    queueState.currentIndex++;
    if (queueState.currentIndex < queueState.files.length) {
      loadQueueItem();
    } else {
      if (typeof queueState.onComplete === "function") {
        queueState.onComplete();
      }
      closeModal();
    }
  }

  // Handle Save Crop
  function handleSaveCrop() {
    if (!cropperInstance) return;

    const saveBtn = document.getElementById("cropper-btn-save");
    const originalBtnHTML = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span>⏳ Compressing...</span>`;

    setTimeout(() => {
      try {
        // Get 1:1 cropped canvas (keep transparent background)
        const croppedCanvas = cropperInstance.getCroppedCanvas({
          fillColor: "transparent",
          imageSmoothingEnabled: true,
          imageSmoothingQuality: "high",
        });

        if (!croppedCanvas) {
          alert("Could not crop image. Please try again.");
          saveBtn.disabled = false;
          saveBtn.innerHTML = originalBtnHTML;
          return;
        }

        const minKB = (currentOptions && currentOptions.minKB) || 20;
        const maxKB = (currentOptions && currentOptions.maxKB) || 50;

        const result = compressCroppedCanvas(croppedCanvas, minKB, maxKB);
        result.originalSizeKB =
          currentOptions && currentOptions.file
            ? (currentOptions.file.size / 1024).toFixed(1)
            : null;

        if (queueState) {
          // Queue item saved
          if (typeof queueState.onSaveEach === "function") {
            queueState.onSaveEach(
              result,
              queueState.files[queueState.currentIndex],
              queueState.currentIndex,
              queueState.files.length,
            );
          }
          destroyCropper();
          queueState.currentIndex++;
          if (queueState.currentIndex < queueState.files.length) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalBtnHTML;
            loadQueueItem();
          } else {
            if (typeof queueState.onComplete === "function") {
              queueState.onComplete();
            }
            closeModal();
          }
        } else {
          // Single item saved
          if (currentOptions && typeof currentOptions.onSave === "function") {
            currentOptions.onSave(result);
          }
          closeModal();
        }
      } catch (err) {
        console.error("Error during image crop & compress:", err);
        alert("Compression error: " + err.message);
      } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalBtnHTML;
      }
    }, 30);
  }

  // Initialize Cropper on target image
  function initCropperOnImage(src) {
    destroyCropper();
    const img = document.getElementById("cropper-target-image");
    const overlay = document.getElementById("custom-cropper-overlay");
    overlay.style.display = "flex";

    function createCropper() {
      if (typeof Cropper === "undefined") {
        alert(
          "Cropper.js library is not loaded. Please check your internet connection.",
        );
        closeModal();
        return;
      }
      if (cropperInstance) destroyCropper();

      cropperInstance = new Cropper(img, {
        aspectRatio:
          currentOptions && currentOptions.targetRatio
            ? currentOptions.targetRatio
            : 1, // Fixed 1:1 Ratio
        viewMode: 1,
        dragMode: "move",
        autoCropArea:
          currentOptions && currentOptions.autoCropArea
            ? currentOptions.autoCropArea
            : 1, // 100% full image coverage
        restore: false,
        guides: true,
        center: true,
        highlight: false,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false,
      });
    }

    img.onload = createCropper;
    img.src = src;
    if (img.complete && img.naturalWidth !== 0) {
      createCropper();
    }
  }

  function loadQueueItem() {
    if (!queueState || queueState.currentIndex >= queueState.files.length)
      return;
    const file = queueState.files[queueState.currentIndex];
    const total = queueState.files.length;
    const currentNum = queueState.currentIndex + 1;

    const titleEl = document.getElementById("cropper-modal-title");
    titleEl.textContent = `Crop Image ${currentNum} of ${total}`;

    const skipBtn = document.getElementById("cropper-btn-skip");
    skipBtn.style.display = total > 1 ? "inline-block" : "none";

    currentOptions = {
      file: file,
      minKB: queueState.minKB,
      maxKB: queueState.maxKB,
    };

    const reader = new FileReader();
    reader.onload = function (e) {
      initCropperOnImage(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  /**
   * Public API
   */
  const ImageCropperModal = {
    /**
     * Open cropper for single image file
     */
    open: function (opts) {
      injectStyles();
      injectModalDOM();

      if (!opts || !opts.file) {
        console.error("ImageCropperModal.open requires a file option");
        return;
      }

      currentOptions = Object.assign(
        {
          file: opts.file,
          targetRatio: 1,
          minKB: 20,
          maxKB: 50,
          title: "Crop & Set Image (1:1 Ratio)",
          onSave: opts.onSave || null,
          onCancel: opts.onCancel || null,
        },
        opts,
      );

      const titleEl = document.getElementById("cropper-modal-title");
      titleEl.textContent = currentOptions.title;

      const ratioBadge = document.getElementById("cropper-modal-ratio-badge");
      if (ratioBadge) {
        if (currentOptions.ratioBadgeText) {
          ratioBadge.textContent = currentOptions.ratioBadgeText;
        } else if (
          Math.abs(currentOptions.targetRatio - 1440 / 520) < 0.1 ||
          Math.abs(currentOptions.targetRatio - 2.77) < 0.1 ||
          Math.abs(currentOptions.targetRatio - 2.8) < 0.1
        ) {
          ratioBadge.textContent = "2.8:1 Website";
        } else if (Math.abs(currentOptions.targetRatio - 3) < 0.1) {
          ratioBadge.textContent = "3:1 Banner";
        } else if (Math.abs(currentOptions.targetRatio - 16 / 9) < 0.05) {
          ratioBadge.textContent = "16:9 Wide";
        } else if (Math.abs(currentOptions.targetRatio - 1.5) < 0.05) {
          ratioBadge.textContent = "1.5:1 Mobile";
        } else if (
          Math.abs(currentOptions.targetRatio - 1.6) < 0.05 ||
          Math.abs(currentOptions.targetRatio - 16 / 10) < 0.05
        ) {
          ratioBadge.textContent = "1.6:1 Mid";
        } else if (Math.abs(currentOptions.targetRatio - 2) < 0.05) {
          ratioBadge.textContent = "2:1 Banner";
        } else if (Math.abs(currentOptions.targetRatio - 4 / 3) < 0.05) {
          ratioBadge.textContent = "4:3 Ratio";
        } else {
          ratioBadge.textContent = "1:1 Ratio";
        }
      }

      const skipBtn = document.getElementById("cropper-btn-skip");
      skipBtn.style.display = "none";

      const reader = new FileReader();
      reader.onload = function (e) {
        initCropperOnImage(e.target.result);
      };
      reader.readAsDataURL(opts.file);
    },

    /**
     * Open cropper queue for multiple image files
     */
    openQueue: function (opts) {
      injectStyles();
      injectModalDOM();

      const files = opts.files ? Array.from(opts.files) : [];
      if (files.length === 0) return;

      queueState = {
        files: files,
        currentIndex: 0,
        targetRatio: 1,
        minKB: opts.minKB || 20,
        maxKB: opts.maxKB || 50,
        onSaveEach: opts.onSaveEach || null,
        onComplete: opts.onComplete || null,
        onCancel: opts.onCancel || null,
      };

      loadQueueItem();
    },

    close: closeModal,
  };

  window.ImageCropperModal = ImageCropperModal;
})(window, document);
