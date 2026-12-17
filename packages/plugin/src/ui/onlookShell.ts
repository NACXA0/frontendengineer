/** Full-page Onlook Desktop editor host (replaces Webflow / v1 shells). */

export function renderOnlookEditorPage(opts: {
  editorJsUrl?: string;
  editorCssUrl?: string;
  connection?: string;
} = {}): string {
  const js = opts.editorJsUrl ?? "/vendor/fe-onlook-editor.js";
  const css = opts.editorCssUrl ?? "/vendor/fe-onlook-editor.css";
  return `<!doctype html>
<html lang="zh-Hans">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>frontendengineer · Onlook Desktop</title>
  <link rel="stylesheet" href="${css}" />
</head>
<body data-fe-shell="onlook" data-connection="${opts.connection ?? "offline-zip"}">
  <div id="fe-onlook-root" data-testid="fe-onlook-root"></div>
  <script type="module" src="${js}"></script>
</body>
</html>`;
}
