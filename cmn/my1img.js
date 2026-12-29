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
  if (t === 'image/png') return canvas.toDataURL('image/png');
  if (t === 'image/webp') return canvas.toDataURL('image/webp', quality);
  const tmp = document.createElement('canvas');
  tmp.width = canvas.width;
  tmp.height = canvas.height;
  const c = tmp.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, tmp.width, tmp.height);
  c.drawImage(canvas, 0, 0);
  return tmp.toDataURL('image/jpeg', quality);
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
    const w = Math.max(100, Math.round(canvas.width * 0.99));
    const h = Math.max(1, Math.round(canvas.height * 0.99));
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
 // Convert image into the exact spec WxH canvas. The whole source is fitted
 // (contain) so the user can drag/zoom inside the frame in fullscreen.
 // Convert image into a canvas no larger than spec WxH, keeping source aspect.
 // Convert image into the exact spec WxH frame, fitting the source with contain.
 function convertToSpec(dataUrl, spec, maxSizeKB, crop) {
  return new Promise((resolve, reject) => {
   const img = new Image();
   img.onload = function () {
    const iw = img.width, ih = img.height;
    let cw = spec.w, ch = spec.h;
    if (!cw && spec.side === 2) cw = Math.max(1, Math.round(ch * iw / ih));
    if (!ch) ch = Math.max(1, Math.round(cw * ih / iw));
    cw = Math.max(1, cw); ch = Math.max(1, ch);
    const z = crop && isFinite(crop.z) && crop.z > 0 ? crop.z : 1;
    const rot = crop && isFinite(crop.rot) ? crop.rot : 0;
    const cx = crop && isFinite(crop.cx) ? crop.cx : iw / 2;
    const cy = crop && isFinite(crop.cy) ? crop.cy : ih / 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    function drawFrame(fw, fh) {
     canvas.width = fw;
     canvas.height = fh;
     ctx.clearRect(0, 0, fw, fh);
     ctx.save();
     ctx.translate(fw / 2, fh / 2);
     ctx.rotate(rot);
     const s = Math.min(fw / iw, fh / ih) * z;
     ctx.drawImage(img, -cx * s, -cy * s, iw * s, ih * s);
     ctx.restore();
    }
    drawFrame(cw, ch);
    resolve(adEncodeFitted(canvas, maxSizeKB, 0.85, drawFrame));
   };
   img.onerror = function () { reject(new Error('Failed to load image for conversion')); };
   img.src = dataUrl;
  });
 }
 // Handle image URL input (used internally after file selection)
 function adSetSaveButtons(disabled) {
  ['saveImageBtn', 'saveImageDirectBtn'].forEach(function (id) {
   var b = document.getElementById(id);
   if (b) b.disabled = !!disabled;
  });
 }

 // Selected-image preview (thumb + info): an image icon placeholder until
 // an image is loaded, the photo afterwards. Reset restores the icon.
 function adSetSelectedThumb(src, info) {
  const thumb = document.getElementById('upSelectedThumb');
  const icon = document.getElementById('upSelectedThumbIcon');
  const infoEl = document.getElementById('upSelectedInfo');
  if (thumb) {
   if (src) { thumb.src = src; thumb.classList.remove('ad-img-hidden'); }
   else { thumb.removeAttribute('src'); thumb.classList.add('ad-img-hidden'); }
  }
  if (icon) icon.classList.toggle('ad-img-hidden', !!src);
  if (infoEl) infoEl.textContent = src ? (info || '') : 'No image selected';
 }
 function adResetSelectedThumb() { adSetSelectedThumb(null, ''); }

 // The preview is one node shown on every tab: inside the upload zone (one
 // row with Browse/file-info) on the Upload tab, in its slot beside the
 // tabs on the URL/Camera tabs. Moved on tab show; updated by id anywhere.
 function adPlaceSelectedPreview(tabId) {
  const box = document.getElementById('upSelectedPreview');
  if (!box) return;
  const zone = document.querySelector('#addImageModal .ad-img-upload-zone');
  const slot = document.getElementById('upSelectedPreviewSlot');
  const target = (tabId === 'upUploadTab') ? zone : slot;
  if (!target || box.parentElement === target) return;
  if (tabId === 'upUploadTab') zone.insertBefore(box, zone.firstChild);
  else target.appendChild(box);
 }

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

   adSetSelectedThumb(originalDataUrl, window._adOrigInfo);

   if (dims.length) {
    // Convert to each configured canvas frame.
    const warnings = [];
    for (let j = 0; j < dims.length; j++) {
     if (window._adImgLoadSeq !== mySeq) return;
     const spec = parseDimSpec(dims[j]);
     if (!spec) continue;
     const idx = j + 1;
     const pv = document.getElementById(pfx + 'CataPopImagePreviewContent' + idx);
     const pi = document.getElementById(pfx + 'CataPopImagePreviewInfo' + idx);
     const gInput = document.getElementById(pfx + 'CataPopG' + idx + 'Input');
     if (spec.w > img.width || (spec.h && img.height < spec.h)) {
      warnings.push('Source ' + img.width + 'x' + img.height + 'px is smaller than the ' +
       spec.w + 'x' + spec.h + 'px frame; the image was fitted inside it.');
     }
     const result = await convertToSpec(originalDataUrl, spec, spec.sizeKB || 0);
     if (pv) {
      pv.innerHTML = `<div class="text-center"><img src="${result.dataUrl}" class="rounded ad-img-preview-img" data-preview-idx="${idx}"></div>`;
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

   // Enable save / preview buttons
   adSetSaveButtons(false);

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

   adSetSaveButtons(true);
   window._adOrigDataUrl = null;
   window._adOrigInfo = '';
   adResetSelectedThumb();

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

 // Open fullscreen editor: whole image fitted to viewport, drag/zoom/rotate.
 window.openCropEditor = function (idx) {
  const dims = Array.isArray(window._imgObjDimensRqd) ? window._imgObjDimensRqd : [];
  const spec = parseDimSpec(dims[idx - 1]);
  const img = window._adOrigImg;
  if (!spec || !img) return;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const cw = spec.w;
  const ch = spec.h || Math.max(1, Math.round(cw * ih / iw));
  const modalId = 'adFullEdit_' + Date.now();
  const body =
   '<div class="ad-full-edit">' +
     '<div class="ad-full-stage" id="' + modalId + '_stage">' +
       '<canvas id="' + modalId + '_canvas"></canvas>' +
       '<div class="ad-full-box" id="' + modalId + '_box"></div>' +
     '</div>' +
     '<div class="ad-full-tools mt-2">' +
       '<button type="button" class="btn btn-sm btn-outline-secondary" data-mode="zoom"><i class="fas fa-magnifying-glass me-1"></i>Zoom</button>' +
       '<button type="button" class="btn btn-sm btn-outline-secondary" data-mode="pan"><i class="fas fa-arrows-alt me-1"></i>Pan</button>' +
       '<button type="button" class="btn btn-sm btn-outline-secondary" data-mode="rotate"><i class="fas fa-rotate me-1"></i>Rotate</button>' +
       '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="reset"><i class="fas fa-undo"></i></button>' +
       '<button type="button" class="btn btn-sm btn-outline-danger" data-act="cancel">Cancel</button>' +
       '<button type="button" class="btn btn-sm btn-primary" data-act="apply"><i class="fas fa-check me-1"></i>Apply</button>' +
     '</div>' +
     '<div class="ad-full-subtools" id="' + modalId + '_sub"></div>' +
   '</div>';
  const m = (typeof create_modal_dynamically === 'function')
   ? create_modal_dynamically(modalId, { dialogClass: 'modal-dialog modal-fullscreen', bodyHtml: body })
   : null;
  if (!m || !m.modalInstance) return;
  const ce = m.contentElement;
  const stage = ce.querySelector('#' + modalId + '_stage');
  const canvas = ce.querySelector('#' + modalId + '_canvas');
  const box = ce.querySelector('#' + modalId + '_box');
  const sub = ce.querySelector('#' + modalId + '_sub');
  const ctx = canvas.getContext('2d');
  let mode = '';
  let rotStart = null;

  if (!window._adCropStates) window._adCropStates = {};
  let st = window._adCropStates[idx];
  if (!st) { st = { z: 1, panX: 0, panY: 0, rot: 0 }; }
  let FW = 0, FH = 0, baseView = 1;

  function sizeCanvas() {
   const r = stage.getBoundingClientRect();
   FW = Math.max(1, Math.round(r.width || window.innerWidth));
   FH = Math.max(1, Math.round(r.height || (window.innerHeight - 130)));
   canvas.width = FW;
   canvas.height = FH;
   baseView = Math.min(FW / iw, FH / ih);
  }
  function layoutBox() {
   const ratio = cw / ch;
   var sv = function (k, d) { return typeof window.mrStyleValue === 'function' ? window.mrStyleValue(k) : d; };
   const maxW = FW * sv('fullBoxMaxW', 0.85), maxH = FH * sv('fullBoxMaxH', 0.85);
   let w = maxW, h = w / ratio;
   if (h > maxH) { h = maxH; w = h * ratio; }
   box.style.setProperty('--ad-box-w', Math.round(w) + 'px');
   box.style.setProperty('--ad-box-h', Math.round(h) + 'px');
   box.style.setProperty('--ad-box-x', Math.round((FW - w) / 2) + 'px');
   box.style.setProperty('--ad-box-y', Math.round((FH - h) / 2) + 'px');
  }
  function boxRect() {
   const r = stage.getBoundingClientRect();
   const sx = FW / r.width, sy = FH / r.height;
   return {
    x: Math.max(0, Math.min(FW - 1, box.offsetLeft * sx)),
    y: Math.max(0, Math.min(FH - 1, box.offsetTop * sy)),
    w: Math.min(FW - box.offsetLeft * sx, box.offsetWidth * sx),
    h: Math.min(FH - box.offsetTop * sy, box.offsetHeight * sy)
   };
  }
  let lastPreviewAt = 0;
  function emitPreview() {
   const now = Date.now();
   if (now - lastPreviewAt < 200) return;
   lastPreviewAt = now;
   try {
    const r = boxRect();
    const small = document.createElement('canvas');
    small.width = 240;
    small.height = Math.max(1, Math.round(240 * r.h / r.w));
    small.getContext('2d').drawImage(canvas, r.x, r.y, r.w, r.h, 0, 0, small.width, small.height);
    document.dispatchEvent(new CustomEvent('my1img-preview', {
     detail: { dataUrl: adToDataUrl(small, 0.7), idx: idx }
    }));
   } catch (e) { }
  }
  function draw() {
   ctx.clearRect(0, 0, FW, FH);
   ctx.save();
   ctx.translate(FW / 2 + (st.panX || 0), FH / 2 + (st.panY || 0));
   ctx.rotate(st.rot || 0);
   const s = baseView * st.z;
   ctx.drawImage(img, -iw * s / 2, -ih * s / 2, iw * s, ih * s);
   ctx.restore();
   emitPreview();
  }
  function setZoom(next) { st.z = Math.max(0.2, Math.min(8, next)); draw(); }
  function stepZoomPx(dir) {
   var s = iw * baseView;
   setZoom((s * st.z + dir) / s);
  }
  function stepPan(dx, dy) {
   st.panX = (st.panX || 0) + dx;
   st.panY = (st.panY || 0) + dy;
   draw();
  }
  function bindHold(btn, action) {
   var delay = 400, t1 = null, t2 = null;
   function stop() { clearTimeout(t1); clearInterval(t2); t1 = t2 = null; delay = 400; }
   btn.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    action();
    t1 = setTimeout(function () {
     t2 = setInterval(function () {
      action();
      delay = Math.max(30, Math.round(delay * 0.75));
      clearInterval(t2);
      t2 = setInterval(action, delay);
     }, delay);
    }, 400);
   });
   ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { btn.addEventListener(ev, stop); });
  }
  function imagePointAt(clientX, clientY) {
   var r = canvas.getBoundingClientRect();
   var px = (clientX - r.left) / r.width * FW;
   var py = (clientY - r.top) / r.height * FH;
   var s = baseView * st.z;
   return {
    x: (px - FW / 2 - (st.panX || 0)) / s + iw / 2,
    y: (py - FH / 2 - (st.panY || 0)) / s + ih / 2
   };
  }
  function pivotViewport(p) {
   var r = canvas.getBoundingClientRect();
   var s = baseView * st.z;
   var dx = (p.x - iw / 2) * s, dy = (p.y - ih / 2) * s;
   var cos = Math.cos(st.rot || 0), sin = Math.sin(st.rot || 0);
   var sx = FW / 2 + (st.panX || 0) + dx * cos - dy * sin;
   var sy = FH / 2 + (st.panY || 0) + dx * sin + dy * cos;
   return { x: r.left + sx / FW * r.width, y: r.top + sy / FH * r.height, r: r };
  }
  function setMode(next) {
   mode = next;
   ce.querySelectorAll('[data-mode]').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-mode') === next);
   });
   if (!sub) return;
   sub.innerHTML = '';
   if (next === 'zoom') {
    sub.innerHTML = '<button type="button" class="ad-full-step" data-zoom-step="1" title="Zoom in 1px"><i class="fas fa-magnifying-glass-plus"></i></button>' +
     '<button type="button" class="ad-full-step" data-zoom-step="-1" title="Zoom out 1px"><i class="fas fa-magnifying-glass-minus"></i></button>';
    sub.querySelectorAll('[data-zoom-step]').forEach(function (b) {
     bindHold(b, function () { stepZoomPx(parseInt(b.getAttribute('data-zoom-step'), 10)); });
    });
   } else if (next === 'pan') {
    sub.innerHTML = '<button type="button" class="ad-full-step" data-pan="up" title="Pan up"><i class="fas fa-arrow-up"></i></button>' +
     '<button type="button" class="ad-full-step" data-pan="left" title="Pan left"><i class="fas fa-arrow-left"></i></button>' +
     '<button type="button" class="ad-full-step" data-pan="down" title="Pan down"><i class="fas fa-arrow-down"></i></button>' +
     '<button type="button" class="ad-full-step" data-pan="right" title="Pan right"><i class="fas fa-arrow-right"></i></button>';
    sub.querySelectorAll('[data-pan]').forEach(function (b) {
     var dir = b.getAttribute('data-pan');
     bindHold(b, function () {
      stepPan(dir === 'left' ? -1 : (dir === 'right' ? 1 : 0), dir === 'up' ? -1 : (dir === 'down' ? 1 : 0));
     });
    });
   } else if (next === 'rotate') {
    sub.innerHTML = '<div class="ad-full-rotate-hint">click on the point on image, to hold to rotate</div>';
   }
  }
  function close() {
   window.removeEventListener('resize', onResize);
   window._adCropStates[idx] = st;
   try { m.modalInstance.hide(); } catch (e) { }
  }
  function onResize() { sizeCanvas(); layoutBox(); draw(); }
  m.modalElement.addEventListener('shown.bs.modal', function () { sizeCanvas(); layoutBox(); draw(); });
  window.addEventListener('resize', onResize);

  const pointers = new Map();
  let pinchDist = 0, pinchZ = 1;
  function dist() {
   const pts = Array.from(pointers.values());
   return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
  canvas.addEventListener('pointerdown', function (e) {
   if (mode === 'rotate') {
    rotStart = { pivot: imagePointAt(e.clientX, e.clientY), v0: { x: e.clientX, y: e.clientY }, r0: st.rot || 0 };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
    return;
   }
   pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
   canvas.setPointerCapture(e.pointerId);
   if (pointers.size === 2) { pinchDist = dist(); pinchZ = st.z; }
   e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
   if (mode === 'rotate') {
    if (!rotStart) return;
    const a = Math.atan2(e.clientY - rotStart.v0.y, e.clientX - rotStart.v0.x);
    st.rot = rotStart.r0 + (a + Math.PI / 2);
    const vp = pivotViewport(rotStart.pivot);
    st.panX = (st.panX || 0) + (rotStart.v0.x - vp.x) / vp.r.width * FW;
    st.panY = (st.panY || 0) + (rotStart.v0.y - vp.y) / vp.r.height * FH;
    draw();
    return;
   }
   if (!pointers.has(e.pointerId)) return;
   const prev = pointers.get(e.pointerId);
   pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
   if (pointers.size >= 2) {
    const d = dist();
    if (pinchDist > 0) setZoom(pinchZ * d / pinchDist);
    return;
   }
   const r = canvas.getBoundingClientRect();
   st.panX = (st.panX || 0) + (e.clientX - prev.x) / r.width * FW;
   st.panY = (st.panY || 0) + (e.clientY - prev.y) / r.height * FH;
   draw();
  });
  function release(e) {
   pointers.delete(e.pointerId);
   if (pointers.size < 2) pinchDist = 0;
   if (mode === 'rotate') rotStart = null;
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', function (e) {
   e.preventDefault();
   const r = canvas.getBoundingClientRect();
   const px = (e.clientX - r.left) / r.width * FW;
   const py = (e.clientY - r.top) / r.height * FH;
   const s1 = baseView * st.z;
   const ix = (px - FW / 2 - (st.panX || 0)) / s1;
   const iy = (py - FH / 2 - (st.panY || 0)) / s1;
   setZoom(st.z * (e.deltaY < 0 ? 1.15 : 0.87));
   const s2 = baseView * st.z;
   st.panX = px - FW / 2 - ix * s2;
   st.panY = py - FH / 2 - iy * s2;
   draw();
  }, { passive: false });

  ce.querySelectorAll('[data-mode]').forEach(function (b) {
   b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
  });
  setMode('zoom');
  ce.querySelector('[data-act="reset"]').addEventListener('click', function () {
   st.z = 1; st.panX = 0; st.panY = 0; st.rot = 0;
   draw();
  });
  ce.querySelector('[data-act="cancel"]').addEventListener('click', close);
  ce.querySelector('[data-act="apply"]').addEventListener('click', function () {
   const btn = ce.querySelector('[data-act="apply"]');
   btn.disabled = true;
   try {
    const r = boxRect();
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const outCtx = out.getContext('2d');
    if (adOutputType() === 'image/jpeg') {
     outCtx.fillStyle = '#ffffff';
     outCtx.fillRect(0, 0, cw, ch);
    }
    outCtx.drawImage(canvas, r.x, r.y, r.w, r.h, 0, 0, cw, ch);
    const result = adEncodeFitted(out, spec.sizeKB || 0, 0.85, null);
    window._adCropStates[idx] = st;
    const gInput = document.getElementById('upCataPopG' + idx + 'Input');
    if (gInput) gInput.value = result.dataUrl;
    const pi = document.getElementById('upCataPopImagePreviewInfo' + idx);
    if (pi) pi.textContent = result.width + 'x' + result.height + 'px - ' + formatSize(result.size);
    const pv = document.getElementById('upCataPopImagePreviewContent' + idx);
    if (pv) pv.innerHTML = '<div class="text-center"><img src="' + result.dataUrl + '" class="rounded ad-img-preview-img" data-preview-idx="' + idx + '"></div>';
    close();
   } catch (err) {
    console.error('Crop apply error:', err);
    window.showelsemodal('Failed to apply crop');
    btn.disabled = false;
   }
  });
  m.modalInstance.show();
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
   ov.style.setProperty('--ad-overlay-bg', typeof window.mrStyleValue === 'function' ? window.mrStyleValue('fullOverlayBg') : 'rgba(0,0,0,.9)');
   if (typeof window.my1NextLayer === 'function') ov.style.setProperty('--ad-overlay-layer', String(window.my1NextLayer()));
   ov.innerHTML = '<img src="' + src + '" alt="Selected image" class="ad-full-image-overlay-img"><div class="ad-full-image-overlay-info">' + info + '</div>';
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
   if (e.target && e.target.id) adPlaceSelectedPreview(e.target.id);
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

  function cardWidthPct(i, n) {
   if (n <= 1) return 100;
   var sv = function (k, d) { return typeof window.mrStyleValue === 'function' ? window.mrStyleValue(k) : d; };
   var baseStep = sv('previewCardStep', 15);
   var minPct = sv('previewCardMin', 50);
   let step = Math.min(baseStep, (100 - minPct) / (n - 1));
   step = Math.max(5, Math.floor(step / 5) * 5);
   return Math.max(minPct, 100 - (i - 1) * step);
  }

  let previewsHTML = '';
  for (let i = 1; i <= outCount; i++) {
   const title = i === 1 ? 'display-img' : (i === outCount ? 'thumbnail' : 'Image ' + (i + 1));
   const infoText = defaultInfoText(i);
   const pct = cardWidthPct(i, outCount);
   previewsHTML += `
                            <div class="col-6">
                                <div class="card border rounded-3 ad-preview-card" data-preview-card="${i}" data-card-pct="${pct}">
                                    <div class="card-header ad-img-card-header py-2 px-3 d-flex align-items-center justify-content-between">
                                        <span class="fw-bold small"><i class="fas fa-image me-1 ad-img-accent"></i> ${title}</span>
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
                                    <div class="border rounded p-3 bg-light upload-zone ad-img-upload-zone">
                                        <div id="upSelectedPreview" class="ad-selected-preview">
                                            <button type="button" class="ad-selected-thumb-btn" onclick="window.upShowFullImage()" title="View full image">
                                                <img id="upSelectedThumb" class="ad-img-hidden" alt="Selected image">
                                                <i id="upSelectedThumbIcon" class="fas fa-image ad-selected-thumb-icon"></i>
                                            </button>
                                            <span id="upSelectedInfo" class="text-muted small">No image selected</span>
                                        </div>
                                        <div id="upUploadZone" class="ad-img-upload-pointer">
                                            <button type="button" class="btn ad-img-btn-outline" id="upBrowseBtn">
                                                <i class="fas fa-folder-open me-2"></i>Browse Files
                                            </button>
                                            <p class="text-muted small mt-1 mb-0">or drag & drop image here</p>
                                        </div>
                                        <div id="upFileInfo" class="ad-img-hidden">
                                            <div class="d-flex align-items-center gap-2">
                                                <i class="fas fa-file-image ad-img-accent ad-img-file-icon"></i>
                                                <div class="text-start">
                                                    <span id="upFileName" class="fw-bold small"></span><br>
                                                    <span id="upFileSize" class="text-muted ad-img-file-size"></span>
                                                </div>
                                                <button type="button" class="btn ad-img-btn-outline btn-sm" id="upChangeBtn">
                                                    <i class="fas fa-exchange-alt me-1"></i> Change Image
                                                </button>
                                                <button type="button" class="btn btn-sm btn-outline-danger" id="upRemoveFileBtn"><i class="fas fa-times"></i></button>
                                            </div>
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
                        <div id="upSelectedPreviewSlot"></div>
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
                        <button type="button" class="btn btn-success rounded-pill px-4" id="saveImageBtn" onclick="window.upShowPreview()" disabled>
                            <i class="fas fa-image me-1"></i> Preview
                        </button>
                        <button type="button" class="btn btn-outline-success rounded-pill px-4" id="saveImageDirectBtn" onclick="window.saveProfileImage()" disabled>
                            <i class="fas fa-check me-1"></i> Use This Image
                        </button>
                    </div>
                </div>
            </div>
        </div>`;

  // Append modal to body
  document.body.insertAdjacentHTML('beforeend', modalHTML);
  document.querySelectorAll('#addImageModal [data-card-pct]').forEach(function (el) {
   el.style.setProperty('--ad-card-w', el.getAttribute('data-card-pct'));
  });
  document.getElementById('addImageModal').addEventListener('click', function (e) {
   var card = e.target && e.target.closest ? e.target.closest('[data-preview-card]') : null;
   if (card) window.openCropEditor(parseInt(card.getAttribute('data-preview-card'), 10));
  });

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
   const activeTab = document.querySelector('#addImageModal .nav-link.active');
   adPlaceSelectedPreview(activeTab && activeTab.id ? activeTab.id : '');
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
     adSetSaveButtons(true);

     // Clear previews (selected thumb back to the icon placeholder)
     window._adOrigDataUrl = null;
     window._adOrigInfo = '';
     adResetSelectedThumb();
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
 window.upShowPreview = function () {
  const finalUrl = document.getElementById('upCataPopFinalImageUrl')?.value || '';
  const items = [];
  let gi = 1;
  while (document.getElementById('upCataPopG' + gi + 'Input')) {
   const v = document.getElementById('upCataPopG' + gi + 'Input').value || '';
   if (v) items.push(v);
   gi++;
  }
  if (!finalUrl && !items.length) { window.showelsemodal('Please add an image first'); return; }
  const imgs = items.length ? items : [finalUrl];
  const id = 'my1ImgPreviewModal_' + Date.now();
  const html = '<div class="p-3"><div class="row g-2">' +
   imgs.map(function (src, i) {
    return '<div class="col-6"><img class="img-fluid rounded" src="' + src + '" alt="Preview ' + (i + 1) + '"></div>';
   }).join('') +
   '</div><div class="d-flex justify-content-end gap-2 mt-3">' +
   '<button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>' +
   '<button type="button" class="btn btn-success" id="' + id + '_use"><i class="fas fa-check me-1"></i>Use This Image</button>' +
   '</div></div>';
  if (typeof create_modal_dynamically !== 'function') { window.saveProfileImage(); return; }
  const m = create_modal_dynamically(id, { bodyHtml: html });
  const use = m.contentElement.querySelector('#' + id + '_use');
  if (use) use.addEventListener('click', function () {
   try { m.modalInstance.hide(); } catch (e) { }
   window.saveProfileImage();
  });
  m.modalInstance.show();
 };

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

 // Shared fullscreen image viewer. Apps call window.my1img.openViewer(src, options).
 // options: { alt, resolve(src), maxScale }. No fixed DOM id: one class-based instance.
 (function () {
  const CLASS = 'my1iv-overlay';
  let active = null;
  const clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };

  function closeViewer() {
   const cur = active;
   if (!cur) return;
   active = null;
   if (cur.onKey) document.removeEventListener('keydown', cur.onKey);
   cur.ov.classList.remove('open');
   setTimeout(function () { if (cur.ov.parentNode) cur.ov.parentNode.removeChild(cur.ov); }, 240);
  }

  window.my1img = window.my1img || {};

  window.my1img.openViewer = function (src, options) {
   if (!src) return null;
   options = options || {};
   closeViewer();

   const layer = (typeof window.my1NextLayer === 'function') ? window.my1NextLayer() : 2147483000;
   const ov = document.createElement('div');
   ov.className = CLASS;
   ov.style.setProperty('--my1iv-layer', String(layer));
   ov.innerHTML =
    '<button type="button" class="my1iv-x" data-vclose aria-label="Close"><i class="fas fa-xmark"></i></button>' +
    '<div class="my1iv-load spinner-border text-light" role="status"><span class="visually-hidden">Loading...</span></div>' +
    '<img class="my1iv-img" alt="">' +
    '<div class="my1iv-tools">' +
      '<button type="button" class="my1iv-btn" data-my1iv="out" title="Zoom out" aria-label="Zoom out"><i class="fas fa-magnifying-glass-minus"></i></button>' +
      '<span class="my1iv-level">100%</span>' +
      '<button type="button" class="my1iv-btn" data-my1iv="in" title="Zoom in" aria-label="Zoom in"><i class="fas fa-magnifying-glass-plus"></i></button>' +
      '<button type="button" class="my1iv-btn" data-my1iv="reset" title="Reset zoom" aria-label="Reset zoom"><i class="fas fa-undo"></i></button>' +
    '</div>';

   const img = ov.querySelector('.my1iv-img');
   img.setAttribute('alt', options.alt || 'Photo');
   const spin = ov.querySelector('.my1iv-load');
   const level = ov.querySelector('.my1iv-level');
   document.body.appendChild(ov);
   requestAnimationFrame(function () { ov.classList.add('open'); });

   let z = 1, tx = 0, ty = 0;
   const maxZ = Number(options.maxScale) > 1 ? Number(options.maxScale) : 4;
   let suppressClick = false;
   const pointers = new Map();
   let pinchDist = 0, pinchZ = 1, lastPan = null, pinchMid = null, pinchFrom = null;

   function apply() {
    if (z <= 1) { z = 1; tx = 0; ty = 0; }
    const w = img.offsetWidth || 1, h = img.offsetHeight || 1;
    const maxX = Math.max(0, w * (z - 1) / 2);
    const maxY = Math.max(0, h * (z - 1) / 2);
    tx = clamp(tx, -maxX, maxX);
    ty = clamp(ty, -maxY, maxY);
    img.style.setProperty('--my1iv-scale', String(z));
    img.style.setProperty('--my1iv-x', Math.round(tx) + 'px');
    img.style.setProperty('--my1iv-y', Math.round(ty) + 'px');
    if (level) level.textContent = Math.round(z * 100) + '%';
   }
   function setZoom(next) { z = clamp(next, 1, maxZ); apply(); }
   function dist() {
    const p = Array.from(pointers.values());
    return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
   }
   function midPoint() {
    const p = Array.from(pointers.values());
    const r = ov.getBoundingClientRect();
    return {
     x: (p[0].x + p[1].x) / 2 - (r.left + r.width / 2),
     y: (p[0].y + p[1].y) / 2 - (r.top + r.height / 2)
    };
   }

   img.addEventListener('pointerdown', function (e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (img.setPointerCapture) { try { img.setPointerCapture(e.pointerId); } catch (ignore) { } }
    if (pointers.size === 2) {
     pinchDist = dist(); pinchZ = z; lastPan = null;
     pinchMid = midPoint(); pinchFrom = { x: tx, y: ty };
    } else if (pointers.size === 1) { lastPan = { x: e.clientX, y: e.clientY }; }
    e.preventDefault();
   });
   img.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2) {
     const d = dist();
     if (pinchDist > 0) {
      const z1 = clamp(pinchZ * d / pinchDist, 1, maxZ);
      const m = midPoint();
      const ratio = z1 / pinchZ;
      tx = m.x - (pinchMid.x - pinchFrom.x) * ratio;
      ty = m.y - (pinchMid.y - pinchFrom.y) * ratio;
      z = z1;
      apply();
      suppressClick = true;
     }
    } else if (lastPan && z > 1) {
     tx += e.clientX - lastPan.x;
     ty += e.clientY - lastPan.y;
     lastPan = { x: e.clientX, y: e.clientY };
     suppressClick = true;
     apply();
    }
    e.preventDefault();
   });
   function release(e) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) { pinchDist = 0; pinchMid = null; pinchFrom = null; }
    if (pointers.size === 1) {
     const p = Array.from(pointers.values())[0];
     lastPan = { x: p.x, y: p.y };
    } else { lastPan = null; }
   }
   img.addEventListener('pointerup', release);
   img.addEventListener('pointercancel', release);
   img.addEventListener('wheel', function (e) {
    e.preventDefault();
    setZoom(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
   }, { passive: false });
   img.addEventListener('dblclick', function () { if (z > 1) setZoom(1); else setZoom(2.5); });

   ov.querySelectorAll('[data-my1iv]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
     e.stopPropagation();
     const act = btn.getAttribute('data-my1iv');
     if (act === 'in') setZoom(z * 1.25);
     else if (act === 'out') setZoom(z / 1.25);
     else if (act === 'reset') setZoom(1);
    });
   });
   ov.querySelector('[data-vclose]').addEventListener('click', function (e) { e.stopPropagation(); closeViewer(); });
   ov.addEventListener('click', function (e) {
    if (e.target !== ov) { suppressClick = false; return; }
    if (suppressClick) { suppressClick = false; return; }
    closeViewer();
   });
   const onKey = function (e) {
    if (e.key === 'Escape') { e.stopImmediatePropagation(); closeViewer(); }
   };
   document.addEventListener('keydown', onKey);

   function show(u) {
    if (!ov.parentNode) return;
    img.src = u;
    if (spin && spin.parentNode) spin.parentNode.removeChild(spin);
    apply();
   }
   if (typeof options.resolve === 'function') {
    try {
     const p = options.resolve(src);
     if (p && typeof p.then === 'function') p.then(show).catch(function () { show(src); });
     else show(p || src);
    } catch (ignore) { show(src); }
   } else { show(src); }

   active = { ov: ov, onKey: onKey };
   return active;
  };
  window.my1img.closeViewer = closeViewer;
 })();

 console.log('ad_img.js loaded successfully');

})();
