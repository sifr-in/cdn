// Thin compatibility wrapper. The real modal implementation lives in cmn/my1e4.js.
// Kept as a module path so existing cs csh entries and cached callers keep working.

window.showMessageModal = function (title, message, isError, onClose) {
 if (typeof window.my1Modal !== 'object' || typeof window.my1Modal.ok !== 'function') return null;
 return window.my1Modal.ok(message, {
  title: title || (isError ? 'Error' : 'Info'),
  tone: isError ? 'error' : 'info',
  onClose: onClose
 });
};

window.showModal = function (opts) {
 opts = opts || {};
 if (typeof window.my1Modal !== 'object') return null;
 if (opts.type === 'confirm') {
  return window.my1Modal.confirm(opts.message, {
   title: opts.title || 'Confirm',
   danger: !!opts.isError
  }).then(function (ok) {
   if (ok && typeof opts.onConfirm === 'function') opts.onConfirm();
   if (!ok && typeof opts.onCancel === 'function') opts.onCancel();
   if (typeof opts.onClose === 'function') opts.onClose();
  });
 }
 return window.my1Modal.ok(opts.message, {
  title: opts.title || (opts.isError ? 'Error' : 'Info'),
  tone: opts.isError ? 'error' : 'info',
  onClose: opts.onClose
 });
};
