// example: const imgObjDimensRqd = ["1920x1080px~1-512kb", "1280x720px~2-256kb", "360×800px~2", "414×896px~1", "500x500", "50x1000"];
// onclick="(async () => { await loadExe2Fn(24, [afterimagesetcallrun, imgObjDimensRqd], [1]); })();"
// window.afterimagesetcallrun = function (obj_imgssss) {do watwaer...}
//
// open_addimage(callback, dimsArray, tabsConfig, existingImgUrl, defnGetUseTheFunction)
//   defnGetUseTheFunction = server/local flag, sourced from mr.da "getDirectIdFromServer"
//          (the caller passes that value through). When 1/true/"server": on "Use This
//          Image", saveProfileImage POSTs the g values via fnj3 (fn 118, payload0.g1/g2/...
//          at top level) and passes the returned {url,g1,g2,...} back to the callback
//          instead of the local imgObj. Anything else keeps the local flow.
//   tabsConfig = { s: [1,2,3], de: 1 }   OR string "1,2,3~1"
//     s   = which tabs to show: 1=Image URL, 2=Upload File, 3=Camera (default [1,2,3])
//          accepts [2,3] | "2,3" | "2 3" | ["2","3"]
//     de  = default active tab on open: 1|2|3 (must be in s, else first of s; default 1)
//          accepts 3 or "3"
//     string form: everything before "~" = tabs to show, after "~" = default tab
//          e.g. "2,3~3" = show Upload + Camera, default Camera
//   examples:
//     open_addimage(cb, dims)                       // all tabs, URL tab active
//     open_addimage(cb, dims, { s: [1,2], de: 2 })  // only URL + Upload, Upload active
//     open_addimage(cb, dims, { s: [3], de: 3 })    // camera only
//     open_addimage(cb, dims, { s: [1,2,3], de: 3 }, preloadUrl, 1) // endpoint flow on save
(function () {
 'use strict';

 console.log('ad_img.js initializing...');

 // Legacy fallback limits (used only when no dimension specs are given)
 const DISP_MAX_WIDTH = 1080;
 const DISP_MAX_SIZE = 512;
 const THMP_MAX_WIDTH = 300;
 const THMP_MAX_SIZE = 32;

 // Format file size
 function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
 }


 // Get image processing limits from global config
 const getImageLimits = function () {
  const config = window[my1uzr.worknOnPg] || {};
  return {
   prodDispMaxWidth: config.prodDispMaxWidth || 1080,
   prodDispMaxSize: config.prodDispMaxSize || 512,
   prodThmpMaxWidth: config.prodThmpMaxWidth || 300,
   prodThmpMaxSize: config.prodThmpMaxSize || 32
  };
 };

 class ImageProcessor {
  constructor() {
   const limits = getImageLimits();
   this.imgWidthForDisplay = limits.prodDispMaxWidth;
   this.imgWidthForThumbnail = limits.prodThmpMaxWidth;
   this.imgMaxSizeForDisplay = limits.prodDispMaxSize * 1024;
   this.imgMaxSizeForThumbnail = limits.prodThmpMaxSize * 1024;
  }

  async loadImage(url) {
   return new Promise((resolve, reject) => {
    const img = new Image();

    if (url && !url.startsWith('data:') && !url.startsWith('blob:')) {
     img.crossOrigin = 'anonymous';
    }

    const timeoutId = setTimeout(() => {
     reject(new Error('Image loading timeout'));
    }, 30000);

    let corsError = false;

    img.onload = () => {
     clearTimeout(timeoutId);
     resolve(img);
    };

    img.onerror = () => {
     clearTimeout(timeoutId);
     if (!corsError && url && !url.startsWith('data:') && !url.startsWith('blob:')) {
      corsError = true;
      console.warn('CORS failed, trying without crossOrigin for:', url);
      const img2 = new Image();
      img2.onload = () => {
       resolve(img2);
      };
      img2.onerror = () => {
       reject(new Error('Failed to load image. The URL may be invalid or blocked.'));
      };
      img2.src = url + (url.includes('?') ? '&_=' : '?_=') + Date.now();
      return;
     }
     reject(new Error('Failed to load image. The URL may be invalid or blocked by CORS.'));
    };

    if (url.startsWith('blob:') || url.startsWith('data:')) {
     img.src = url;
    } else {
     const cacheBuster = url.includes('?') ? '&_=' + Date.now() : '?_=' + Date.now();
     img.src = url + cacheBuster;
    }
   });
  }

  getImageDetails(img, blob = null) {
   const details = {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    aspectRatio: ((img.naturalWidth || img.width) / (img.naturalHeight || img.height)).toFixed(2),
    type: 'Unknown',
    size: 'Unknown',
    sizeInBytes: 0
   };
   if (blob) {
    details.size = this.formatFileSize(blob.size);
    details.sizeInBytes = blob.size;
    details.type = blob.type || 'image/png';
   }
   return details;
  }

  formatFileSize(bytes) {
   if (!bytes || bytes === 0) return '0 Bytes';
   const k = 1024;
   const sizes = ['Bytes', 'KB', 'MB', 'GB'];
   const i = Math.floor(Math.log(bytes) / Math.log(k));
   return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  calculateReduction(originalSize, compressedSize) {
   if (!originalSize || originalSize === 0) return 0;
   return ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
  }

  async compressImage(img, targetWidth, quality = 0.85) {
   const canvas = document.createElement('canvas');
   const ctx = canvas.getContext('2d');
   const aspectRatio = img.naturalWidth / img.naturalHeight;
   const newWidth = Math.min(targetWidth, img.naturalWidth);
   const newHeight = newWidth / aspectRatio;
   canvas.width = newWidth;
   canvas.height = newHeight;
   ctx.imageSmoothingEnabled = true;
   ctx.imageSmoothingQuality = 'high';
   ctx.drawImage(img, 0, 0, newWidth, newHeight);
   return new Promise((resolve) => {
    canvas.toBlob((blob) => {
     resolve({ blob: blob, dataUrl: canvas.toDataURL('image/jpeg', quality), width: newWidth, height: newHeight });
    }, 'image/jpeg', quality);
   });
  }

  async compressImageWithSizeLimit(img, targetWidth, maxSizeBytes, quality = 0.85) {
   let result = await this.compressImage(img, targetWidth, quality);
   let currentQuality = quality;
   while (result.blob.size > maxSizeBytes && currentQuality > 0.1) {
    currentQuality -= 0.05;
    result = await this.compressImage(img, targetWidth, currentQuality);
   }
   return result;
  }

  async processImage(url) {
   try {
    const originalImg = await this.loadImage(url);
    let originalBlob = null;
    try {
     const response = await fetch(url, {
      mode: 'cors',
      cache: 'no-cache'
     });
     if (response.ok) {
      originalBlob = await response.blob();
     }
    } catch (e) {
     console.warn('Could not fetch image as blob, using canvas fallback:', e);
    }

    if (!originalBlob) {
     try {
      const canvas = document.createElement('canvas');
      canvas.width = originalImg.naturalWidth || originalImg.width || 200;
      canvas.height = originalImg.naturalHeight || originalImg.height || 200;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(originalImg, 0, 0);
      originalBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
     } catch (canvasError) {
      console.warn('Canvas fallback failed:', canvasError);
      try {
       const dataUrl = originalImg.src;
       if (dataUrl && dataUrl.startsWith('data:')) {
        const response = await fetch(dataUrl);
        originalBlob = await response.blob();
       }
      } catch (finalError) {
       console.warn('Final fallback failed:', finalError);
      }
     }
    }

    if (!originalBlob) {
     const canvas = document.createElement('canvas');
     canvas.width = originalImg.naturalWidth || originalImg.width || 200;
     canvas.height = originalImg.naturalHeight || originalImg.height || 200;
     const ctx = canvas.getContext('2d');
     ctx.drawImage(originalImg, 0, 0);
     originalBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
    }

    const originalDetails = this.getImageDetails(originalImg, originalBlob);

    const displayResult = await this.compressImageWithSizeLimit(
     originalImg,
     this.imgWidthForDisplay,
     this.imgMaxSizeForDisplay,
     0.9
    );

    const thumbnailResult = await this.compressImageWithSizeLimit(
     originalImg,
     this.imgWidthForThumbnail,
     this.imgMaxSizeForThumbnail,
     0.8
    );

    return {
     original: { img: originalImg, blob: originalBlob, details: originalDetails, dataUrl: url },
     display: {
      img: displayResult,
      details: {
       width: displayResult.width, height: displayResult.height,
       aspectRatio: (displayResult.width / displayResult.height).toFixed(2),
       size: this.formatFileSize(displayResult.blob.size),
       sizeInBytes: displayResult.blob.size, type: 'image/jpeg',
       reduction: this.calculateReduction(originalDetails.sizeInBytes, displayResult.blob.size)
      },
      dataUrl: displayResult.dataUrl, blob: displayResult.blob
     },
     thumbnail: {
      img: thumbnailResult,
      details: {
       width: thumbnailResult.width, height: thumbnailResult.height,
       aspectRatio: (thumbnailResult.width / thumbnailResult.height).toFixed(2),
       size: this.formatFileSize(thumbnailResult.blob.size),
       sizeInBytes: thumbnailResult.blob.size, type: 'image/jpeg',
       reduction: this.calculateReduction(originalDetails.sizeInBytes, thumbnailResult.blob.size)
      },
      dataUrl: thumbnailResult.dataUrl, blob: thumbnailResult.blob
     }
    };
   } catch (error) {
    throw new Error(`Image processing failed: ${error.message}`);
   }
  }
 }

 const imageProcessor = new ImageProcessor();

 // Compress and resize image
 // ---- output format: follow the source so PNG/WebP transparency survives ----
 function adDetectType(src) {
  if (typeof src !== 'string') return 'image/jpeg';
  const m = src.match(/^(?:data:)?(image\/(?:png|webp|jpe?g))/i);
  if (m) return m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  if (/\.webp(?:[?#]|$)/i.test(src)) return 'image/webp';
  if (/\.png(?:[?#]|$)/i.test(src)) return 'image/png';
  return 'image/jpeg';
 }
 function adSetOutputType(src, fileType) {
  const fromFile = adDetectType(fileType || '');
  const t = fromFile !== 'image/jpeg' ? fromFile : adDetectType(src);
  window._adOutType = (t === 'image/png' || t === 'image/webp') ? t : 'image/jpeg';
  window._adWebpChecked = false;
  return window._adOutType;
 }
 function adOutputType() {
  let t = window._adOutType || 'image/jpeg';
  if (t === 'image/webp' && !window._adWebpChecked) {
   window._adWebpChecked = true;
   try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    if (c.toDataURL('image/webp', 0.8).indexOf('data:image/webp') !== 0) window._adOutType = 'image/png';
   } catch (e) { window._adOutType = 'image/png'; }
   t = window._adOutType;
  }
  return t;
 }
 function adToDataUrl(canvas, quality) {
  const t = adOutputType();
  return t === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL(t, quality);
 }
 function adEncodeFitted(canvas, maxSizeKB, quality, redraw) {
  let q = quality;
  let data = adToDataUrl(canvas, q);
  if (maxSizeKB > 0 && adOutputType() !== 'image/png') {
   while (data.length > maxSizeKB * 1024 && q > 0.1) {
    q -= 0.1;
    data = adToDataUrl(canvas, q);
   }
  }
  if (maxSizeKB > 0) {
   while (data.length > maxSizeKB * 1024 && canvas.width > 100) {
    const w = Math.max(100, Math.round(canvas.width * 0.9));
    const h = Math.max(1, Math.round(canvas.height * 0.9));
    if (typeof redraw === 'function') redraw(w, h);
    else { canvas.width = w; canvas.height = h; }
    data = adToDataUrl(canvas, q);
   }
  }
  return { dataUrl: data, width: canvas.width, height: canvas.height, size: data.length };
 }

 function compressAndResizeImage(dataUrl, maxWidth, maxSizeKB, quality = 0.85) {
  return new Promise((resolve, reject) => {
   const img = new Image();
   img.onload = function () {
    let width = img.width;
    let height = img.height;

    if (width > maxWidth) {
     height = Math.round((height * maxWidth) / width);
     width = maxWidth;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    resolve(adEncodeFitted(canvas, maxSizeKB, quality, function (w, h) {
     canvas.width = w;
     canvas.height = h;
     ctx.drawImage(img, 0, 0, w, h);
    }));
   };
   img.onerror = function () {
    reject(new Error('Failed to load image for processing'));
   };
   img.src = dataUrl;
  });
 }

 // Parse a dimension spec like "1920x1080px~1-512kb" (side 1 = width required, side 2 = height required, no ~ = both exact, optional -<size>kb cap)
 function parseDimSpec(spec) {
  const m = String(spec || '').match(/^(\d+)\s*[x×]\s*(\d+)(?:\s*px)?(?:\s*~\s*([12]))?(?:-(\d+)\s*kb)?$/i);
  if (!m) return null;
  return { w: parseInt(m[1], 10), h: parseInt(m[2], 10), side: m[3] ? parseInt(m[3], 10) : 0, sizeKB: m[4] ? parseInt(m[4], 10) : 0 };
 }

 // Convert image into an exact WxH frame (cover crop), optionally honoring an interactive crop state {z, cx, cy}
 function convertToSpec(dataUrl, spec, maxSizeKB, crop) {
  return new Promise((resolve, reject) => {
   const img = new Image();
   img.onload = function () {
    const iw = img.width, ih = img.height;
    let cw = spec.w, ch = spec.h;
    if (!ch) {
     // auto height: keep the source aspect ratio, never upscale
     cw = Math.min(cw, iw);
     ch = Math.max(1, Math.round(cw * ih / iw));
    } else {
     const scale = Math.min(1, cw / iw, ch / ih);
     cw = Math.max(1, Math.round(cw * scale));
     ch = Math.max(1, Math.round(ch * scale));
    }
    const z = crop && isFinite(crop.z) && crop.z > 0 ? crop.z : 1;
    const cx = crop && isFinite(crop.cx) ? crop.cx : iw / 2;
    const cy = crop && isFinite(crop.cy) ? crop.cy : ih / 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    function drawFrame(fw, fh) {
     const baseScale = Math.max(fw / iw, fh / ih);
     const effScale = baseScale * z;
     const sw = Math.min(iw, fw / effScale);
     const sh = Math.min(ih, fh / effScale);
     const sx = cx - sw / 2;
     const sy = cy - sh / 2;
     canvas.width = fw;
     canvas.height = fh;
     const srcX0 = Math.max(0, sx);
     const srcY0 = Math.max(0, sy);
     const srcX1 = Math.min(iw, sx + sw);
     const srcY1 = Math.min(ih, sy + sh);
     const srcW = srcX1 - srcX0;
     const srcH = srcY1 - srcY0;
     if (srcW > 0 && srcH > 0) {
      ctx.drawImage(img, srcX0, srcY0, srcW, srcH, (srcX0 - sx) / sw * fw, (srcY0 - sy) / sh * fh, srcW / sw * fw, srcH / sh * fh);
     }
    }
    drawFrame(cw, ch);

    resolve(adEncodeFitted(canvas, maxSizeKB, 0.85, drawFrame));
   };
   img.onerror = function () {
    reject(new Error('Failed to load image for conversion'));
   };
   img.src = dataUrl;
  });
 }

 // Handle image URL input (used internally after file selection)
 window.handleImageUrlInput = async function (url, prefix, fileType) {
  if (!url) return;
  adSetOutputType(url, fileType);

  window._adImgLoadSeq = (window._adImgLoadSeq || 0) + 1;
  const mySeq = window._adImgLoadSeq;

  const pfx = prefix || 'up';
  const dims = Array.isArray(window._imgObjDimensRqd) ? window._imgObjDimensRqd : [];
  const outCount = dims.length ? dims.length : 2;

  try {
   // Show processing indicators
   for (let i = 1; i <= outCount; i++) {
    const previewEl = document.getElementById(pfx + 'CataPopImagePreviewContent' + i);
    if (previewEl) {
     previewEl.innerHTML = '<div class="text-center text-muted py-2"><div class="spinner-border spinner-border-sm ad-img-accent mb-1"></div><p class="mb-0 small">Processing...</p></div>';
    }
   }

   // Load image
   const img = new Image();
   img.crossOrigin = 'anonymous';

   await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = url;
   });
   if (window._adImgLoadSeq !== mySeq) return;

   // Original
   const origCanvas = document.createElement('canvas');
   origCanvas.width = img.width;
   origCanvas.height = img.height;
   const origCtx = origCanvas.getContext('2d');
   origCtx.drawImage(img, 0, 0);
   const originalDataUrl = adToDataUrl(origCanvas, 0.9);
   const origSize = originalDataUrl.length;

   window._adOrigImg = img;
   window._adOrigDataUrl = originalDataUrl;
   window._adCropStates = {};
   window._adOrigInfo = `${img.width}×${img.height}px · ${formatSize(origSize)}`;

   const selThumb = document.getElementById('upSelectedThumb');
   const selInfo = document.getElementById('upSelectedInfo');
   const selBox = document.getElementById('upSelectedPreview');
   if (selThumb) selThumb.src = originalDataUrl;
   if (selInfo) selInfo.textContent = window._adOrigInfo;
   if (selBox) selBox.classList.remove('ad-img-hidden');

   if (dims.length) {
    // Convert to each required dimension. Skip a size when the source width
    // is not above the next smaller configured width.
    const warnings = [];
    const allWidths = dims.map(function (d) {
     var s = parseDimSpec(d);
     return s ? s.w : 0;
    }).filter(function (w) { return w > 0; });
    for (let j = 0; j < dims.length; j++) {
     if (window._adImgLoadSeq !== mySeq) return;
     const spec = parseDimSpec(dims[j]);
     if (!spec) continue;
     const idx = j + 1;
     const pv = document.getElementById(pfx + 'CataPopImagePreviewContent' + idx);
     const pi = document.getElementById(pfx + 'CataPopImagePreviewInfo' + idx);
     const gInput = document.getElementById(pfx + 'CataPopG' + idx + 'Input');
     const smallerWidths = allWidths.filter(function (w) { return w < spec.w; });
     const nextSmaller = smallerWidths.length ? Math.max.apply(null, smallerWidths) : 0;
     if (nextSmaller && img.width <= nextSmaller) {
      const note = 'Skipped ' + spec.w + 'px output: source width ' + img.width +
       'px is not above the next size (' + nextSmaller + 'px).';
      if (pv) pv.innerHTML = '<div class="ad-img-skipped text-muted small p-2">' + note + '</div>';
      if (pi) pi.textContent = note;
      if (gInput) gInput.value = '';
      warnings.push(note);
      continue;
     }
     if (spec.w > img.width) {
      warnings.push('Image will be better if width is more than ' + spec.w +
       'px (source ' + img.width + 'px); ' + spec.w + 'px output was capped.');
     }
     if (spec.h && img.height < spec.h) {
      warnings.push('Image will be better if height is more than ' + spec.h +
       'px (source ' + img.height + 'px).');
     }
     const result = await convertToSpec(originalDataUrl, spec, spec.sizeKB || 0);
     if (pv) {
      pv.innerHTML = `<div class="text-center"><img src="${result.dataUrl}" class="rounded ad-img-preview-img" title="Click to zoom / reposition"></div>`;
      pv.style.cursor = 'pointer';
      pv.onclick = function () { window.openCropEditor(idx); };
     }
     if (pi) {
      pi.textContent = `${result.width}×${result.height}px · ${formatSize(result.size)}`;
     }
     if (gInput) gInput.value = result.dataUrl;
    }
    if (warnings.length) {
     if (typeof window.showMessageModal === 'function') {
      window.showMessageModal('Info', warnings.join('\n'), false);
     } else if (typeof window.showelsemodal === 'function') {
      window.showelsemodal(warnings.join('\n'));
     }
    }
   } else {
    // Display size
    if (window._adImgLoadSeq !== mySeq) return;
    const displayResult = await compressAndResizeImage(originalDataUrl, DISP_MAX_WIDTH, DISP_MAX_SIZE, 0.85);
    const dispPreview = document.getElementById(pfx + 'CataPopImagePreviewContent1');
    const dispInfo = document.getElementById(pfx + 'CataPopImagePreviewInfo1');
    if (dispPreview) {
     dispPreview.innerHTML = `<img src="${displayResult.dataUrl}" class="rounded ad-img-preview-img">`;
    }
    if (dispInfo) {
     dispInfo.textContent = `${displayResult.width}×${displayResult.height}px · ${formatSize(displayResult.size)}`;
    }

    // Thumbnail
    const thumbResult = await compressAndResizeImage(originalDataUrl, THMP_MAX_WIDTH, THMP_MAX_SIZE, 0.7);
    const thumbPreview = document.getElementById(pfx + 'CataPopImagePreviewContent2');
    const thumbInfo = document.getElementById(pfx + 'CataPopImagePreviewInfo2');
    if (thumbPreview) {
     thumbPreview.innerHTML = `<img src="${thumbResult.dataUrl}" class="rounded ad-img-preview-img">`;
    }
    if (thumbInfo) {
     thumbInfo.textContent = `${thumbResult.width}×${thumbResult.height}px · ${formatSize(thumbResult.size)}`;
    }

    // Store processed images (backward compat g1/g2)
    const g1Input = document.getElementById(pfx + 'CataPopG1Input');
    const g2Input = document.getElementById(pfx + 'CataPopG2Input');
    if (g1Input) g1Input.value = displayResult.dataUrl;
    if (g2Input) g2Input.value = thumbResult.dataUrl;
   }

   // Store original
   const finalUrlInput = document.getElementById(pfx + 'CataPopFinalImageUrl');
   if (finalUrlInput) finalUrlInput.value = originalDataUrl;

   // Enable save button
   const saveBtn = document.getElementById('saveImageBtn');
   if (saveBtn) saveBtn.disabled = false;

   // Show file info
   const fileInfo = document.getElementById('upFileInfo');
   const uploadZone = document.getElementById('upUploadZone');
   if (fileInfo && uploadZone) {
    fileInfo.style.display = 'block';
    uploadZone.style.display = 'none';
    document.getElementById('upFileName').textContent = 'Image loaded';
    document.getElementById('upFileSize').textContent = `${img.width}×${img.height}px · ${formatSize(origSize)}`;
   }

   if (window._adImgLoadSeq !== mySeq) return;
   window._upProdImageFailed = false;

  } catch (error) {
   console.error('Image processing error:', error);
   window._upProdImageFailed = true;
   if (window._adImgLoadSeq !== mySeq) return;

   const saveBtn = document.getElementById('saveImageBtn');
   if (saveBtn) saveBtn.disabled = true;

   const fileInfo = document.getElementById('upFileInfo');
   const uploadZone = document.getElementById('upUploadZone');
   if (fileInfo && uploadZone) {
    fileInfo.style.display = 'none';
    uploadZone.style.display = 'block';
   }

   let host = '';
   try { host = new URL(url).hostname; } catch (e) { host = ''; }
   const msg = host ? host + " doesn't allow using this URL" : 'Failed';

   for (let i = 1; i <= outCount; i++) {
    const previewEl = document.getElementById(pfx + 'CataPopImagePreviewContent' + i);
    if (previewEl) {
     previewEl.innerHTML = '<div class="text-center text-danger py-2"><i class="fas fa-exclamation-circle fa-2x mb-1 d-block"></i><span class="small">' + msg + '</span></div>';
    }
   }
  }
 };

 // Handle file upload
 window.handleFileUpload = async function (fileInput, prefix) {
  const file = fileInput.files[0];
  if (!file) return;

  const pfx = prefix || 'up';

  if (!file.type.match('image.*')) {
   window.showelsemodal('Please select an image file');
   return;
  }

  if (file.size > 10 * 1024 * 1024) {
   window.showelsemodal('Image size should be less than 10MB');
   return;
  }

  // Show file info immediately
  document.getElementById('upFileInfo').style.display = 'block';
  document.getElementById('upUploadZone').style.display = 'none';
  document.getElementById('upFileName').textContent = file.name;
  document.getElementById('upFileSize').textContent = formatSize(file.size);

  const reader = new FileReader();
  reader.onload = async function (e) {
   await window.handleImageUrlInput(e.target.result, pfx, file.type);
  };
  reader.readAsDataURL(file);
 };

 // Handle URL input in the modal (like ed_prod.js)
 window.upImgUrlInput = function (el) {
  const v = (el.value || '').trim();
  if (!v || v.startsWith('data:')) return;

  const fi = document.getElementById('upCataPopFileInput');
  if (fi) fi.value = '';
  const ui = document.getElementById('upFileInfo');
  if (ui) ui.style.display = 'none';
  const uz = document.getElementById('upUploadZone');
  if (uz) uz.style.display = 'block';

  window.handleImageUrlInput(v, 'up');
 };

 // Open inline crop/zoom editor for a specific preview (exact fixed WxH frame)
 window.openCropEditor = function (idx) {
  const dims = Array.isArray(window._imgObjDimensRqd) ? window._imgObjDimensRqd : [];
  const spec = parseDimSpec(dims[idx - 1]);
  const img = window._adOrigImg;
  const pv = document.getElementById('upCataPopImagePreviewContent' + idx);
  if (!spec || !spec.h || !img || !pv) return;
  pv.onclick = null;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const cw = spec.w, ch = spec.h;
  const baseScale = Math.max(cw / iw, ch / ih);
  const zMin = 1;

  if (!window._adCropStates) window._adCropStates = {};
  let st = window._adCropStates[idx];
  if (!st) {
   st = { z: zMin, cx: iw / 2, cy: ih / 2 };
   window._adCropStates[idx] = st;
  }

  const prevHTML = pv.innerHTML;
  const cardBody = pv.closest('.card-body');
  const prevBodyCss = cardBody ? cardBody.style.cssText : '';

  pv.innerHTML = `
            <div class="crop-editor w-100" data-crop-idx="${idx}">
                <div class="crop-frame ad-img-crop-frame">
                    <canvas id="cropCanvas_${idx}" class="ad-img-crop-canvas"></canvas>
                </div>
                <div class="d-flex flex-wrap justify-content-center gap-1 mt-2">
                    <button type="button" class="btn btn-sm btn-outline-secondary crop-zoom-out" title="Zoom out"><i class="fas fa-minus"></i></button>
                    <button type="button" class="btn btn-sm btn-outline-secondary crop-reset" title="Reset"><i class="fas fa-undo"></i></button>
                    <button type="button" class="btn btn-sm btn-outline-secondary crop-zoom-in" title="Zoom in"><i class="fas fa-plus"></i></button>
                    <button type="button" class="btn btn-sm ad-img-btn-outline crop-cancel">Cancel</button>
                    <button type="button" class="btn btn-sm btn-primary crop-apply"><i class="fas fa-check me-1"></i>Apply</button>
                </div>
                <small class="d-block text-muted mt-1 ad-img-hint">Drag or arrow keys to move · Scroll / +/- to zoom</small>
            </div>`;

  if (cardBody) {
   cardBody.style.maxHeight = 'none';
   cardBody.style.overflowY = 'auto';
  }

  const editor = pv.querySelector('.crop-editor');
  const frame = pv.querySelector('.crop-frame');
  const canvas = pv.querySelector('#cropCanvas_' + idx);
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  // Fit the frame inside the card without overlapping borders
  function layoutFrame() {
   const maxW = Math.max(80, Math.min(360, (cardBody ? cardBody.clientWidth : 360) - 12));
   const maxH = 200;
   const ratio = ch / cw;
   let dw = maxW;
   let dh = Math.round(dw * ratio);
   if (dh > maxH) { dh = maxH; dw = Math.round(dh / ratio); }
   frame.style.width = dw + 'px';
   frame.style.height = dh + 'px';
   canvas.style.width = '100%';
   canvas.style.height = '100%';
  }
  layoutFrame();

  function draw() {
   const effScale = baseScale * st.z;
   st.cx = Math.max(0, Math.min(iw, st.cx));
   st.cy = Math.max(0, Math.min(ih, st.cy));

   ctx.clearRect(0, 0, cw, ch);
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(0, 0, cw, ch);

   const iwPx = iw * effScale;
   const ihPx = ih * effScale;
   ctx.drawImage(img, cw / 2 - st.cx * effScale, ch / 2 - st.cy * effScale, iwPx, ihPx);
  }

  // Nudge the image with arrow keys
  function onKey(e) {
   if (!e.key.startsWith('Arrow')) return;
   e.preventDefault();
   const effScale = baseScale * st.z;
   const step = 24 / effScale;
   if (e.key === 'ArrowUp') st.cy -= step;
   else if (e.key === 'ArrowDown') st.cy += step;
   else if (e.key === 'ArrowLeft') st.cx -= step;
   else if (e.key === 'ArrowRight') st.cx += step;
   draw();
  }
  document.addEventListener('keydown', onKey);
  window._adCropCleanup = function () {
   document.removeEventListener('keydown', onKey);
   if (cardBody) cardBody.style.cssText = prevBodyCss;
  };

  function restorePreview(html) {
   document.removeEventListener('keydown', onKey);
   pv.innerHTML = html;
   pv.style.cursor = 'pointer';
   pv.onclick = function () { window.openCropEditor(idx); };
   if (cardBody) cardBody.style.cssText = prevBodyCss;
   window._adCropCleanup = null;
  }

  // Pan by dragging anywhere on the frame (mouse + touch)
  let dragging = false, lastX = 0, lastY = 0;
  frame.addEventListener('pointerdown', function (e) {
   dragging = true;
   lastX = e.clientX; lastY = e.clientY;
   frame.setPointerCapture(e.pointerId);
   e.preventDefault();
  });
  frame.addEventListener('pointermove', function (e) {
   if (!dragging) return;
   const rect = frame.getBoundingClientRect();
   const pxScale = canvas.width / rect.width;
   const effScale = baseScale * st.z;
   st.cx -= (e.clientX - lastX) * pxScale / effScale;
   st.cy -= (e.clientY - lastY) * pxScale / effScale;
   lastX = e.clientX; lastY = e.clientY;
   draw();
  });
  frame.addEventListener('pointerup', function () { dragging = false; });
  frame.addEventListener('pointercancel', function () { dragging = false; });

  // Zoom with mouse wheel (keep the point under the cursor stable)
  frame.addEventListener('wheel', function (e) {
   e.preventDefault();
   const rect = frame.getBoundingClientRect();
   const px = (e.clientX - rect.left) / rect.width * cw;
   const py = (e.clientY - rect.top) / rect.height * ch;
   const effScale = baseScale * st.z;
   const sx = st.cx + (px - cw / 2) / effScale;
   const sy = st.cy + (py - ch / 2) / effScale;
   st.z = Math.max(zMin, Math.min(8, st.z * (e.deltaY < 0 ? 1.15 : 0.87)));
   const effScale2 = baseScale * st.z;
   st.cx = sx - (px - cw / 2) / effScale2;
   st.cy = sy - (py - ch / 2) / effScale2;
   draw();
  }, { passive: false });

  editor.querySelector('.crop-zoom-in').addEventListener('click', function () {
   st.z = Math.min(8, st.z * 1.2); draw();
  });
  editor.querySelector('.crop-zoom-out').addEventListener('click', function () {
   st.z = Math.max(zMin, st.z / 1.2); draw();
  });
  editor.querySelector('.crop-reset').addEventListener('click', function () {
   st.z = zMin; st.cx = iw / 2; st.cy = ih / 2; draw();
  });
  editor.querySelector('.crop-cancel').addEventListener('click', function () {
   delete window._adCropStates[idx];
   restorePreview(prevHTML);
  });
  editor.querySelector('.crop-apply').addEventListener('click', function () {
   const btn = editor.querySelector('.crop-apply');
   btn.disabled = true;
   btn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Applying...';
   const outCrop = { z: Math.max(st.z, 1), cx: st.cx, cy: st.cy };
   convertToSpec(window._adOrigDataUrl, spec, spec.sizeKB || 0, outCrop).then(function (result) {
    window._adCropStates[idx] = outCrop;
    const gInput = document.getElementById('upCataPopG' + idx + 'Input');
    if (gInput) gInput.value = result.dataUrl;
    const pi = document.getElementById('upCataPopImagePreviewInfo' + idx);
    if (pi) pi.textContent = result.width + '×' + result.height + 'px · ' + formatSize(result.size);
    restorePreview(`<div class="text-center"><img src="${result.dataUrl}" class="rounded ad-img-preview-img" title="Click to zoom / reposition"></div>`);
   }).catch(function (err) {
    console.error('Crop apply error:', err);
    window.showelsemodal('Failed to apply crop');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-check me-1"></i>Apply';
   });
  });

  draw();
 };

 // ==================== Camera capture support ====================
 window._upCamStream = null;
 window._upCamFacing = 'environment';

 function upCamStop() {
  if (window._upCamStream) {
   window._upCamStream.getTracks().forEach(function (t) { t.stop(); });
   window._upCamStream = null;
  }
  const video = document.getElementById('upCameraVideo');
  if (video) {
   video.srcObject = null;
   video.style.transform = 'none';
  }
  window._upCamMirrored = false;
  const stBtn = document.getElementById('upCameraStartBtn');
  const capBtn = document.getElementById('upCameraCaptureBtn');
  const stopBtn = document.getElementById('upCameraStopBtn');
  const flipBtn = document.getElementById('upCameraFlipBtn');
  const sel = document.getElementById('upCameraDeviceSel');
  if (stBtn) stBtn.disabled = false;
  if (capBtn) capBtn.disabled = true;
  if (stopBtn) stopBtn.disabled = true;
  if (flipBtn) flipBtn.disabled = true;
  if (sel) { sel.style.display = 'none'; sel.innerHTML = ''; }
 }

 async function upCamStart(deviceId, facingMode) {
  const msgEl = document.getElementById('upCameraMsg');
  function showMsg(m) {
   if (msgEl) { msgEl.textContent = m || ''; msgEl.style.display = m ? 'block' : 'none'; }
  }
  try {
   showMsg('');
   if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showMsg('Camera not supported (HTTPS required)');
    return;
   }
   const face = facingMode || window._upCamFacing || 'environment';
   upCamStop();
   const constraints = deviceId
    ? { video: { deviceId: { exact: deviceId } } }
    : { video: { facingMode: face } };
   const stream = await navigator.mediaDevices.getUserMedia(constraints);
   window._upCamStream = stream;
   if (!deviceId) window._upCamFacing = face;
   const video = document.getElementById('upCameraVideo');
   const mirrored = !deviceId && face === 'user';
   window._upCamMirrored = mirrored;
   if (video) {
    video.srcObject = stream;
    video.style.transform = mirrored ? 'scaleX(-1)' : 'none';
    video.play().catch(function () { });
   }
   document.getElementById('upCameraStartBtn').disabled = true;
   document.getElementById('upCameraCaptureBtn').disabled = false;
   document.getElementById('upCameraStopBtn').disabled = false;
   const flipBtn = document.getElementById('upCameraFlipBtn');
   if (flipBtn) flipBtn.disabled = false;
   try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter(function (d) { return d.kind === 'videoinput'; });
    const sel = document.getElementById('upCameraDeviceSel');
    if (sel && cams.length > 1) {
     sel.innerHTML = cams.map(function (c, i) {
      return '<option value="' + c.deviceId + '">' + (c.label || ('Camera ' + (i + 1))) + '</option>';
     }).join('');
     if (deviceId) sel.value = deviceId;
     sel.style.display = 'block';
    }
   } catch (e) { /* device list optional */ }
  } catch (err) {
   console.error('Camera error:', err);
   const name = err && err.name;
   showMsg(name === 'NotAllowedError' ? 'Camera permission denied'
    : name === 'NotFoundError' ? 'No camera found'
     : name === 'NotReadableError' ? 'Camera is in use by another app'
      : 'Failed to open camera');
   upCamStop();
  }
 }

 async function upCamFlip() {
  if (!window._upCamStream) return;
  window._upCamFacing = window._upCamFacing === 'user' ? 'environment' : 'user';
  await upCamStart(null);
 }

 function upCamCapture() {
  const video = document.getElementById('upCameraVideo');
  if (!video || !window._upCamStream || !video.videoWidth) return;
  const canvas = document.getElementById('upCameraCanvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (window._upCamMirrored) {
   ctx.translate(canvas.width, 0);
   ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  upCamStop();
  window.handleImageUrlInput(dataUrl, 'up');
 }

 if (!window.__adImgCamWired) {
  window.__adImgCamWired = true;
  document.addEventListener('click', function (e) {
   if (e.target.closest('#upCameraStartBtn')) upCamStart();
   else if (e.target.closest('#upCameraCaptureBtn')) upCamCapture();
   else if (e.target.closest('#upCameraStopBtn')) upCamStop();
   else if (e.target.closest('#upCameraFlipBtn')) upCamFlip();
  });
  window.upShowFullImage = function () {
   const src = window._adOrigDataUrl;
   if (!src) return;
   const info = window._adOrigInfo || '';
   if (typeof create_modal_dynamically === 'function') {
    const m = create_modal_dynamically('adFullImageModal', {
     dialogClass: 'modal-dialog modal-fullscreen',
     bodyHtml: '<div class="ad-full-image-wrap"><button type="button" class="btn btn-sm btn-secondary mb-2" data-bs-dismiss="modal"><i class="fas fa-xmark me-1"></i>Close</button><img src="' + src + '" alt="Selected image"><div class="ad-full-image-info">' + info + '</div></div>'
    });
    if (m && m.modalInstance) m.modalInstance.show();
    return;
   }
   const ov = document.createElement('div');
   ov.className = 'ad-full-image-overlay';
   ov.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;background:rgba(0,0,0,.9);';
   if (typeof window.my1NextLayer === 'function') ov.style.zIndex = String(window.my1NextLayer());
   ov.innerHTML = '<img src="' + src + '" alt="Selected image" style="max-width:94vw;max-height:84vh;object-fit:contain;"><div style="color:#fff;margin-top:10px;">' + info + '</div>';
   ov.addEventListener('click', function () { if (ov.parentNode) ov.parentNode.removeChild(ov); });
   document.body.appendChild(ov);
  };
  document.addEventListener('change', function (e) {
   if (e.target && e.target.id === 'upCameraDeviceSel') upCamStart(e.target.value);
  });
  document.addEventListener('shown.bs.tab', function (e) {
   if (e.target && e.target.id === 'upCameraTab') {
    upCamStart();
   } else if (e.target && (e.target.id === 'upUrlTab' || e.target.id === 'upUploadTab')) {
    upCamStop();
   }
  });
  document.addEventListener('hidden.bs.modal', function (e) {
   if (e.target && e.target.id === 'addImageModal') upCamStop();
  });
 }

  // Server-vs-local flag (mr.da "getDirectIdFromServer"): 1/true/"server" => server
  // (POST fn:118 and use the returned g1/g2); anything else => local data-URLs.
  function adServerFlag() {
   var v = window._adDefnGetUseTheFunction;
   if (v === 1 || v === true) return true;
   var s = String(v == null ? '' : v).toLowerCase();
   return s === '1' || s === 'true' || s === 'server';
  }

  // Open add image modal
  window.open_addimage = function (...arg) {
  console.log('open_addimage called');

  // arg is a rest parameter, so it is always an array-like object and never a
  // function itself. The callback is the FIRST element, so test arg[0].
  window._afterImageSet = typeof arg !== 'undefined' && arg.length > 0 && typeof arg[0] === 'function' ? arg[0] : null;
  window._imgObjDimensRqd = typeof arg !== 'undefined' && Array.isArray(arg[1]) ? arg[1].slice() : ["500x500"];
  // tabs config: {s:[2,3], de:2} or string "2,3~2" (1=URL, 2=Upload, 3=Camera)
  const rawTabs = (typeof arg !== 'undefined' && arg.length > 2) ? arg[2] : null;
  let showList = [1, 2, 3];
  let defTab = 1;
  {
   let sPart = null, dePart = null;
   if (typeof rawTabs === 'string') {
    const p = rawTabs.split('~');
    sPart = p[0] || '';
    dePart = p[1];
   } else if (rawTabs && typeof rawTabs === 'object' && !Array.isArray(rawTabs)) {
    sPart = rawTabs.s;
    dePart = rawTabs.de;
   }
   if (sPart != null && String(sPart).indexOf('~') !== -1) {
    const p = String(sPart).split('~');
    sPart = p[0];
    if (dePart == null) dePart = p[1];
   }
   if (sPart != null && String(sPart) !== '') {
    const arr = Array.isArray(sPart) ? sPart : String(sPart).split(/[,\s]+/);
    const parsed = arr.map(function (v) { return parseInt(v, 10); })
     .filter(function (v) { return v === 1 || v === 2 || v === 3; });
    if (parsed.length) showList = parsed;
   }
   if (!showList.length) showList = [1, 2, 3];
   const d = parseInt(dePart, 10);
   defTab = (d === 1 || d === 2 || d === 3) && showList.indexOf(d) !== -1 ? d : showList[0];
  }
  window._adImgTabs = { s: showList.slice(), de: defTab };
  window._adDefnGetUseTheFunction = (typeof arg !== 'undefined' && arg.length > 4 && arg[4] != null) ? arg[4] : '';
  const existingModal = document.getElementById('addImageModal');
  if (existingModal) {
   existingModal.remove();
  }

  // 4th arg optionally preloads an existing image. Falls back to the legacy
  // dpLinkHidden field so any other caller keeps working unchanged.
  const existingImgUrl = (typeof arg !== 'undefined' && typeof arg[3] === 'string' && arg[3] !== '')
   ? arg[3]
   : (document.getElementById('dpLinkHidden')?.value || '');

  // existingImgUrl is caller/data supplied and gets written into HTML attributes
  // below, so escape it for attribute context.
  const escAttr = s => String(s)
   .replace(/&/g, '&amp;')
   .replace(/"/g, '&quot;')
   .replace(/</g, '&lt;')
   .replace(/>/g, '&gt;');
  const existingImgUrlAttr = escAttr(existingImgUrl);

  const dims = Array.isArray(window._imgObjDimensRqd) ? window._imgObjDimensRqd : [];
  const outCount = dims.length ? dims.length : 2;

  let hiddenInputsHTML = '<input type="hidden" id="upCataPopFinalImageUrl" value="' + existingImgUrlAttr + '">';
  for (let j = 1; j <= outCount; j++) {
   hiddenInputsHTML += '<input type="hidden" id="upCataPopG' + j + 'Input" value="">';
  }

  function defaultInfoText(i) {
   if (dims.length) {
    const spec = parseDimSpec(dims[i - 1]);
    return spec ? spec.w + '×' + (spec.h ? spec.h + 'px' : 'auto') + (spec.sizeKB ? ' · max ' + spec.sizeKB + 'KB' : '') : (dims[i - 1] || '');
   }
   return i === 1 ? 'max ' + DISP_MAX_WIDTH + 'px' : 'max ' + THMP_MAX_WIDTH + 'px';
  }

  let previewsHTML = '';
  for (let i = 1; i <= outCount; i++) {
   const title = i === 1 ? 'display-img' : (i === outCount ? 'thumbnail' : 'Image ' + (i + 1));
   const infoText = defaultInfoText(i);
   previewsHTML += `
                            <div class="col-12 border border-dark">
                                <div class="card border rounded-3">
                                    <div class="card-header ad-img-card-header py-2 px-3 d-flex align-items-center justify-content-between">
                                        <span class="fw-bold small"><i class="fas fa-image me-1 ad-img-accent"></i> ${title}</span> <span>Click for Drag/Crop</span>
                                    </div>
                                    <div class="card-body p-2 text-center ad-img-preview-card">
                                        <div id="upCataPopImagePreviewContent${i}" class="d-flex align-items-center justify-content-center h-100">
                                            <div class="text-muted small"><i class="fas fa-image fa-2x mb-1 d-block ad-img-empty-icon"></i><span>No image</span></div>
                                        </div>
                                    </div>
                                    <span id="upCataPopImagePreviewInfo${i}" class="text-muted ad-img-info">${infoText}</span>
                                </div>
                            </div>`;
  }

  // Create modal HTML
  const modalHTML = `
        <div class="modal fade" id="addImageModal" tabindex="-1" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered modal-lg">
                <div class="modal-content shadow-lg border-0 rounded-4">
                    <div class="modal-header border-bottom bg-light rounded-top-4 px-4 py-3">
                        <h5 class="modal-title fw-bold"><i class="fas fa-camera me-2 ad-img-accent"></i>Add Profile Photo</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body px-4 py-4">
                     <div class="d-flex flex-wrap gap-3 align-items-start">
                        <div class="mb-3 flex-grow-1 ad-img-selection">
                            <ul class="nav nav-pills mb-2 ad-img-tabs" id="upInputTabs" role="tablist">
                                ${showList.includes(1) ? `<li class="nav-item" role="presentation">
                                    <button class="nav-link ${defTab === 1 ? 'active' : ''}" id="upUrlTab" data-bs-toggle="pill" data-bs-target="#upUrlPane" type="button" role="tab">
                                        <i class="fas fa-link me-1"></i>Image URL
                                    </button>
                                </li>` : ''}
                                ${showList.includes(2) ? `<li class="nav-item" role="presentation">
                                    <button class="nav-link ${defTab === 2 ? 'active' : ''}" id="upUploadTab" data-bs-toggle="pill" data-bs-target="#upUploadPane" type="button" role="tab">
                                        <i class="fas fa-cloud-upload-alt me-1"></i>Upload File
                                    </button>
                                </li>` : ''}
                                ${showList.includes(3) ? `<li class="nav-item" role="presentation">
                                    <button class="nav-link ${defTab === 3 ? 'active' : ''}" id="upCameraTab" data-bs-toggle="pill" data-bs-target="#upCameraPane" type="button" role="tab">
                                        <i class="fas fa-camera me-1"></i>Camera
                                    </button>
                                </li>` : ''}
                            </ul>
                            <div class="tab-content">
                                <div class="tab-pane fade ${defTab === 1 ? 'show active' : ''}" id="upUrlPane" role="tabpanel">
                                    <input type="url" name="h" id="upCataPopImageUrlInput"
                                           class="form-control form-control-sm border border-dark"
                                           value="${existingImgUrlAttr}" placeholder="https://example.com/image.jpg"
                                           oninput="if(this.value && !this.value.startsWith('data:')) { upImgUrlInput(this); }">
                                </div>
                                <div class="tab-pane fade border border-dark ${defTab === 2 ? 'show active' : ''}" id="upUploadPane" role="tabpanel">
                                    <input type="file" id="upCataPopFileInput" accept="image/*" class="ad-img-hidden" onchange="window.handleFileUpload(this, 'up')">
                                    <div class="border rounded p-3 text-center bg-light upload-zone ad-img-upload-zone">
                                        <div id="upUploadZone" class="ad-img-upload-pointer">
                                            <button type="button" class="btn ad-img-btn-outline" id="upBrowseBtn">
                                                <i class="fas fa-folder-open me-2"></i>Browse Files
                                            </button>
                                            <p class="text-muted small mt-1 mb-0">or drag & drop image here</p>
                                        </div>
                                        <div id="upFileInfo" class="ad-img-hidden">
                                            <div class="d-flex align-items-center justify-content-between">
                                                <div class="d-flex align-items-center gap-2">
                                                    <i class="fas fa-file-image ad-img-accent ad-img-file-icon me-2"></i>
                                                    <div class="text-start">
                                                        <span id="upFileName" class="fw-bold small"></span><br>
                                                        <span id="upFileSize" class="text-muted ad-img-file-size"></span>
                                                    </div>
                                                </div>
                                                <button type="button" class="btn btn-sm btn-outline-danger" id="upRemoveFileBtn"><i class="fas fa-times"></i></button>
                                            </div>
                                            <button type="button" class="btn ad-img-btn-outline btn-sm w-100 mt-2" id="upChangeBtn">
                                                <i class="fas fa-exchange-alt me-1"></i> Change Image
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div class="tab-pane fade border border-dark ${defTab === 3 ? 'show active' : ''}" id="upCameraPane" role="tabpanel" class="ad-img-camera-pane">
                                    <video id="upCameraVideo" autoplay playsinline muted class="ad-img-camera-video"></video>
                                    <canvas id="upCameraCanvas" class="ad-img-hidden"></canvas>
                                    <p id="upCameraMsg" class="small text-danger text-center mt-2 mb-0 ad-img-hidden"></p>
                                    <div class="d-flex flex-wrap justify-content-center align-items-center gap-2 mt-2">
                                        <select id="upCameraDeviceSel" class="form-select form-select-sm w-auto ad-img-hidden"></select>
                                        <button type="button" class="btn btn-sm ad-img-btn-outline" id="upCameraStartBtn"><i class="fas fa-camera me-1"></i>Retake</button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary" id="upCameraFlipBtn" disabled><i class="fas fa-sync-alt me-1"></i>Flip</button>
                                        <button type="button" class="btn btn-sm btn-success" id="upCameraCaptureBtn" disabled><i class="fas fa-camera me-1"></i>Capture</button>
                                        <button type="button" class="btn btn-sm btn-outline-danger" id="upCameraStopBtn" disabled><i class="fas fa-times"></i></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div id="upSelectedPreview" class="ad-selected-preview ad-img-hidden">
                            <button type="button" class="ad-selected-thumb-btn" onclick="window.upShowFullImage()" title="View full image">
                                <img id="upSelectedThumb" alt="Selected image">
                            </button>
                            <span id="upSelectedInfo" class="text-muted small"></span>
                        </div>
                     </div>

                        <!-- Hidden fields -->
                        ${hiddenInputsHTML}
                        
                        <!-- Previews -->
                        <div class="row g-3 mt-2">
                            ${previewsHTML}
                        </div>
                    </div>
                    <div class="modal-footer border-top bg-light rounded-bottom-4 px-4 py-3">
                        <button type="button" class="btn btn-secondary rounded-pill px-4" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-success rounded-pill px-4" id="saveImageBtn" onclick="saveProfileImage()" disabled>
                            <i class="fas fa-check me-1"></i> Use This Image
                        </button>
                    </div>
                </div>
            </div>
        </div>`;

  // Append modal to body
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  // Initialize and show modal
  const modalElement = document.getElementById('addImageModal');
  const modal = new bootstrap.Modal(modalElement, {
   backdrop: 'static',
   keyboard: false
  });
  modal.show();

  modalElement.classList.add('ad-img-modal-shell');

  // Setup handlers after modal is shown
  modalElement.addEventListener('shown.bs.modal', function () {
   const fileInput = document.getElementById('upCataPopFileInput');
   const uploadZone = document.getElementById('upUploadZone');
   const changeBtn = document.getElementById('upChangeBtn');
   const removeBtn = document.getElementById('upRemoveFileBtn');

   // Click upload zone to trigger file input
   if (uploadZone && fileInput) {
    uploadZone.addEventListener('click', () => fileInput.click());
   }

   // Change button
   if (changeBtn && fileInput) {
    changeBtn.addEventListener('click', (e) => {
     e.preventDefault();
     fileInput.click();
    });
   }

   // Remove button
   if (removeBtn && fileInput) {
    removeBtn.addEventListener('click', (e) => {
     e.preventDefault();
     fileInput.value = '';
     window._adOrigImg = null;
     window._adCropStates = {};
     document.getElementById('upFileInfo').style.display = 'none';
     document.getElementById('upUploadZone').style.display = 'block';
     document.getElementById('saveImageBtn').disabled = true;

     // Clear previews
     const selBoxClear = document.getElementById('upSelectedPreview');
     if (selBoxClear) selBoxClear.classList.add('ad-img-hidden');
     for (let i = 1; i <= outCount; i++) {
      const previewEl = document.getElementById('upCataPopImagePreviewContent' + i);
      const infoEl = document.getElementById('upCataPopImagePreviewInfo' + i);
      if (previewEl) {
       previewEl.innerHTML = '<div class="text-muted small"><i class="fas fa-image fa-2x mb-1 d-block ad-img-empty-icon"></i><span>No image</span></div>';
      }
      if (infoEl) {
       infoEl.textContent = defaultInfoText(i);
      }
     }
    });
   }

   // Drag and drop
   if (uploadZone && fileInput) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt =>
     uploadZone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); })
    );
    uploadZone.addEventListener('drop', function (e) {
     const files = e.dataTransfer.files;
     if (files.length > 0 && files[0].type.startsWith('image/')) {
      const dt = new DataTransfer(); dt.items.add(files[0]);
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
     }
    });
   }

   // File input change
   if (fileInput) {
    fileInput.addEventListener('change', function () {
     if (this.files && this.files.length > 0) {
      window.handleFileUpload(this, 'up');
     }
    });
   }

   // Process existing image if present
   if (existingImgUrl && existingImgUrl !== '') {
    setTimeout(() => {
     Promise.resolve(window.handleImageUrlInput(existingImgUrl, 'up')).then(() => {
      var t = window._adImgTabs || { s: [1, 2, 3], de: 1 };
      var d = t.de;
      if (t.s.indexOf(d) === -1) d = t.s[0] || 1;
      if (d === 3) { var b1 = document.getElementById('upCameraTab'); if (b1) b1.click(); }
      else if (d === 2) { var b2 = document.getElementById('upUploadTab'); if (b2) b2.click(); }
      else { var b3 = document.getElementById('upUrlTab'); if (b3) b3.click(); }
     });
    }, 300);
   } else {
    var t = window._adImgTabs || { s: [1, 2, 3], de: 1 };
    var d = t.de;
    if (t.s.indexOf(d) === -1) d = t.s[0] || 1;
    if (d === 3) { var c1 = document.getElementById('upCameraTab'); if (c1) c1.click(); }
    else if (d === 2) { var c2 = document.getElementById('upUploadTab'); if (c2) c2.click(); }
    else { var c3 = document.getElementById('upUrlTab'); if (c3) c3.click(); }
   }
  });

  // Clean up on modal hide
  modalElement.addEventListener('hidden.bs.modal', function () {
   if (typeof window._adCropCleanup === 'function') {
    window._adCropCleanup();
    window._adCropCleanup = null;
   }
   modal.dispose();
   modalElement.remove();
  });
 };

 // Save profile image
 window.saveProfileImage = async function () {
  const finalImageUrl = document.getElementById('upCataPopFinalImageUrl')?.value || '';

  const gValues = [];
  let gi = 1;
  while (document.getElementById('upCataPopG' + gi + 'Input')) {
   gValues.push(document.getElementById('upCataPopG' + gi + 'Input').value || '');
   gi++;
  }

  const imgObj = { "url": finalImageUrl };
  gValues.forEach(function (v, i) {
   imgObj['g' + (i + 1)] = v;
  });

  if (!finalImageUrl && !gValues.some(function (v) { return v; })) {
   window.showelsemodal('Please add an image first');
   return;
  }

  let cbArg = imgObj;
  if (adServerFlag()) {
   const pObj = {};
   gValues.forEach(function (v, i) {
    if (v) pObj['g' + (i + 1)] = v;
   });
   if (!Object.keys(pObj).length) {
    window.showelsemodal('Please add an image first');
    return;
   }
   clearPayload0();
   const savedPayload = Object.assign({}, window.payload0 || {});
   savedPayload.fn = 118;
   savedPayload.ul = "4/a.php";
   savedPayload.gt = 4;
   Object.assign(savedPayload, pObj);
   let response = null;
   try {
    response = await fnj4(null, savedPayload, 0, 1, null, 20000, 2, 1);
    //response = await window.fnj3("https://my1.in/4/a.php", savedPayload, 0, true, null, 20000, 0, 1, 1, 1);
    if (!(response && response.su == 1)) {
     window.showelsemodal((response && (response.ms || response.m)) || 'Could not save image');
     return;
    }
   } catch (e) {
    console.error('saveImage endpoint error:', e);
    window.showelsemodal('Could not save image: ' + ((e && e.message) || e));
    return;
   } finally {
    Object.keys(pObj).forEach(function (k) { try { delete savedPayload[k]; } catch (eX) { } });
    try { delete savedPayload.fn; } catch (eX) { }
   }
   // Use ONLY values the server actually echoed. The local pObj fallback is what used
   // to leak giant data-URLs into u/b6 and leave the gallery rendering empty after submit.
   let out = {};
   const echoed = {};
   Object.keys(pObj).forEach(function (k) {
    if (response && response[k] != null && response[k] !== '') {
     out[k] = response[k];
     echoed[k] = true;
    } else {
     out[k] = pObj[k];
    }
   });
   const rU = (response && response.url != null && response.url !== '') ? response.url : null;
   if (rU) out.url = rU;
   console.debug('[img:server]', { fn: 118, response: response, out: out });
   // Commit only when the server returned something renderable (URL, data:/blob:,
   // a bare 20+ char id, or a "thumb display" id pair). Otherwise fail loudly rather
   // than storing a token that resolves to a broken image.
   let usable = false;
   Object.keys(echoed).forEach(function (k) {
    if (usable) return;
    const s = String(out[k]).trim();
    if (!s) return;
    if (s.indexOf('://') !== -1 || s.indexOf('data:') === 0 || s.indexOf('blob:') === 0) usable = true;
    else if (/^[A-Za-z0-9_-]{20,}(\s+[A-Za-z0-9_-]{20,})?$/.test(s)) usable = true;
   });
   if (!usable && rU && String(rU).indexOf('data:') !== 0) {
    const sU = String(rU).trim();
    if (sU.indexOf('://') !== -1 || /^[A-Za-z0-9_-]{20,}$/.test(sU)) usable = true;
   }
   if (!usable) {
    window.showelsemodal('Server returned an unusable image token. Please try again.');
    return;
   }
   cbArg = out;
  }

  // Store in hidden fields on main form (prefer server-returned g values when present)
  const dpLinkHidden = document.getElementById('dpLinkHidden');
  if (dpLinkHidden) {
   dpLinkHidden.value = cbArg.url || cbArg.g1 || finalImageUrl || gValues[0] || gValues[1] || '';
  }

  const dpG1Hidden = document.getElementById('dpG1Hidden');
  const dpG2Hidden = document.getElementById('dpG2Hidden');
  if (dpG1Hidden) dpG1Hidden.value = cbArg.g1 || '';
  if (dpG2Hidden) dpG2Hidden.value = cbArg.g2 || '';

  // Show preview on main form
  const previewContainer = document.getElementById('dpPreviewContainer');
  const previewThumb = document.getElementById('dpPreviewThumb');
  if (previewContainer && previewThumb && (cbArg.g2 || cbArg.g1 || finalImageUrl)) {
   previewThumb.src = cbArg.g2 || cbArg.g1 || finalImageUrl;
   previewContainer.style.display = 'block';
  }

  // Hide add button
  // Scoped to the modal: the previous document-wide '.section-card ...' match could
  // hide an unrelated button on the host page. This app manages its own buttons.
  const btn = document.querySelector('#addImageModal .section-card .btn-outline-secondary');
  if (btn) {
   btn.style.display = 'none';
  }

  // Close the add-image modal first, then run the end callback last (so a callback that
  // opens its own modal/picker never fights with this one).
  const modalElement = document.getElementById('addImageModal');
  const modal = bootstrap.Modal.getInstance(modalElement);
  if (modal) {
   modal.hide();
  }

  try {
   if (typeof window._afterImageSet === 'function') {
    window._afterImageSet(cbArg);
   }
  } catch (eCB) {
   console.error('image callback error:', eCB);
  }
 };

 window.removeProfileImage = function () {
  const dpLinkHidden = document.getElementById('dpLinkHidden');
  const dpG1Hidden = document.getElementById('dpG1Hidden');
  const dpG2Hidden = document.getElementById('dpG2Hidden');
  if (dpLinkHidden) dpLinkHidden.value = '';
  if (dpG1Hidden) dpG1Hidden.value = '';
  if (dpG2Hidden) dpG2Hidden.value = '';

  const previewContainer = document.getElementById('dpPreviewContainer');
  if (previewContainer) previewContainer.style.display = 'none';

  // Scoped to the modal: the previous document-wide '.section-card ...' match could
  // hide an unrelated button on the host page. This app manages its own buttons.
  const btn = document.querySelector('#addImageModal .section-card .btn-outline-secondary');
  if (btn) btn.style.display = '';

  console.log('Profile image removed');
 };

 console.log('ad_img.js loaded successfully');

})();
