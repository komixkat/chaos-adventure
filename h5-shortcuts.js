(() => {
  'use strict';

  function hasDebugParameter(location) {
    return new URLSearchParams(location.search).get('debug') === '1';
  }

  function isDebugEnabled() {
    if (hasDebugParameter(window.location)) return true;
    if (window.parent === window) return false;
    try {
      return hasDebugParameter(window.parent.location);
    } catch {
      return false;
    }
  }

  const debugEnabled = isDebugEnabled();

  function matchesKey(event, key) {
    const upperKey = key.toUpperCase();
    return (typeof event.key === 'string' && event.key.toLowerCase() === key)
      || event.code === 'Key' + upperKey
      || event.keyCode === upperKey.charCodeAt(0);
  }

  window.addEventListener('keydown', event => {
    const inspectorKey = matchesKey(event, 'i') || matchesKey(event, 'j');
    const sourceKey = matchesKey(event, 'u');
    const saveKey = matchesKey(event, 's');
    const windowsShortcut = event.ctrlKey && ((event.shiftKey && inspectorKey) || sourceKey || saveKey);
    const macShortcut = event.metaKey && ((event.altKey && (inspectorKey || sourceKey)) || saveKey);

    if (event.key === 'F12' || event.code === 'F12' || event.keyCode === 123 || windowsShortcut || macShortcut) {
      if (debugEnabled) {
        // Let the browser handle the shortcut before the game can cancel it.
        event.stopImmediatePropagation();
      } else {
        event.preventDefault();
      }
    }
  }, true);

  if (debugEnabled) return;
  window.addEventListener('contextmenu', event => {
    if (event.pointerType === 'touch' || (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents)) return;
    event.preventDefault();
  }, true);
})();
