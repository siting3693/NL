export function isWebsiteEditorPath(pathname: string): boolean {
  return /^\/account\/businesses\/[^/]+\/website\/?$/.test(pathname);
}

export function createWebsiteHistoryRefreshHandlers(
  getPathname: () => string,
  refresh: () => void,
  schedule: (callback: () => void) => unknown = (callback) =>
    globalThis.setTimeout(callback, 0),
) {
  let refreshPending = false;

  function refreshIfReturningToEditor() {
    if (!isWebsiteEditorPath(getPathname()) || refreshPending) return;

    refreshPending = true;
    schedule(() => {
      refreshPending = false;
      if (isWebsiteEditorPath(getPathname())) refresh();
    });
  }

  return {
    onPopState: refreshIfReturningToEditor,
    onPageShow(event: { persisted: boolean }) {
      if (event.persisted) refreshIfReturningToEditor();
    },
  };
}
