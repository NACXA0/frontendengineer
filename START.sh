#!/usr/bin/env bash
# frontendengineer — Debian 交互式入口
# 解压安装包后于本目录直接执行：./START.sh
# 所有路径相对本脚本所在目录，无需移动。

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

VERSION="$(node -p "require('./package.json').version" 2>/dev/null || echo "0.1.0")"
RELEASE_DIR="$ROOT/release"
STAGING_NAME="frontendengineer"
PREVIEW_PORT="${PREVIEW_PORT:-5177}"

c_reset=$'\033[0m'
c_bold=$'\033[1m'
c_dim=$'\033[2m'
c_green=$'\033[32m'
c_yellow=$'\033[33m'
c_cyan=$'\033[36m'
c_red=$'\033[31m'

info()  { printf '%s%s%s\n' "$c_cyan" "$*" "$c_reset"; }
ok()    { printf '%s%s%s\n' "$c_green" "$*" "$c_reset"; }
warn()  { printf '%s%s%s\n' "$c_yellow" "$*" "$c_reset"; }
err()   { printf '%s%s%s\n' "$c_red" "$*" "$c_reset" >&2; }

pause() {
  echo
  read -r -p "按 Enter 返回菜单…" _
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1
}

check_debian() {
  if [[ -f /etc/os-release ]]; then
    # shellcheck source=/dev/null
    . /etc/os-release
    case "${ID:-}:${ID_LIKE:-}" in
      *debian*|*ubuntu*) return 0 ;;
    esac
    warn "当前系统 ID=${ID:-unknown}，脚本按 Debian/Ubuntu 设计，可继续尝试。"
  fi
}

ensure_node() {
  if need_cmd node && need_cmd npm; then
    local major
    major="$(node -p "process.versions.node.split('.')[0]")"
    if (( major < 18 )); then
      err "需要 Node.js ≥ 18，当前：$(node -v)"
      tip_install_node
      return 1
    fi
    ok "Node $(node -v) · npm $(npm -v)"
    return 0
  fi
  err "未找到 node / npm。"
  tip_install_node
  return 1
}

tip_install_node() {
  cat <<EOF
${c_dim}Debian/Ubuntu 可安装 Node 20：
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
或：sudo apt-get install -y nodejs npm${c_reset}
EOF
}

auto_update() {
  if [[ -d "$ROOT/.git" ]] && need_cmd git; then
    info "检测到 Git 仓库，尝试拉取更新…"
    if git -C "$ROOT" pull --ff-only; then
      ok "已快进更新到最新提交。"
    else
      warn "git pull 未成功（可能有本地改动或无远程），继续使用当前目录内容。"
    fi
  else
    info "非 Git 工作副本或未安装 git，跳过自动更新（使用安装包内版本 $VERSION）。"
  fi
}

# 安装包必须自带的已构建产物（安装步骤不编译）
require_built_dist() {
  local missing=0
  local f
  for f in \
    packages/core/dist/index.js \
    packages/cli/dist/index.js \
    packages/plugin/dist/ui/shell.js \
    packages/plugin/dist/ui/boxEdit.js
  do
    if [[ ! -f "$ROOT/$f" ]]; then
      err "缺少已构建文件：$f"
      missing=1
    fi
  done
  if (( missing )); then
    err "当前目录不是完整安装包。请解压官方 zip，或由维护者执行菜单「构建安装包」后再分发。"
    return 1
  fi
  return 0
}

# 仅在「构建安装包」时执行：编译并写入 dist
do_frontend_build() {
  info "安装构建依赖并编译前端（仅打包步骤）…"
  npm install
  npm run build
  mkdir -p "$ROOT/packages/plugin/dist/ui"
  if [[ -f "$ROOT/packages/plugin/src/ui/shell.css" ]]; then
    cp -f "$ROOT/packages/plugin/src/ui/shell.css" "$ROOT/packages/plugin/dist/ui/shell.css"
  fi
  require_built_dist || {
    err "前端构建未产出必要 dist"
    return 1
  }
  ok "前端构建完成。"
}

do_install() {
  echo
  info "=== 安装 / 自动更新（使用包内已构建产物，不编译前端）==="
  check_debian
  ensure_node || return 1
  auto_update

  require_built_dist || return 1

  info "安装运行时依赖（npm install，不执行 build）…"
  npm install

  ok "安装完成。可用菜单「本地开发预览」或 CLI：npx frontendengineer init | watch"
}

do_pack() {
  echo
  info "=== 构建安装压缩包（含前端编译）==="
  ensure_node || return 1

  if ! need_cmd zip; then
    err "需要 zip 命令：sudo apt-get install -y zip"
    return 1
  fi

  do_frontend_build || return 1

  mkdir -p "$RELEASE_DIR"
  local stamp stage archive
  stamp="$(date +%Y%m%d-%H%M%S)"
  stage="$(mktemp -d)"
  archive="$RELEASE_DIR/${STAGING_NAME}-${VERSION}-debian-${stamp}.zip"

  info "暂存目录：$stage/$STAGING_NAME"
  mkdir -p "$stage/$STAGING_NAME"

  # 仅必要内容：清单/锁文件、源码、已构建 dist、scripts、docs、本 START.sh
  # 不含 node_modules / .git / release
  for f in package.json package-lock.json tsconfig.base.json vitest.config.ts LICENSE README.md START.sh; do
    [[ -f "$ROOT/$f" ]] && cp -a "$ROOT/$f" "$stage/$STAGING_NAME/"
  done

  mkdir -p "$stage/$STAGING_NAME/scripts" "$stage/$STAGING_NAME/docs" "$stage/$STAGING_NAME/fixtures"
  cp -a "$ROOT/scripts/." "$stage/$STAGING_NAME/scripts/"
  [[ -d "$ROOT/docs" ]] && cp -a "$ROOT/docs/." "$stage/$STAGING_NAME/docs/"
  [[ -f "$ROOT/fixtures/profile.default.json" ]] && cp -a "$ROOT/fixtures/profile.default.json" "$stage/$STAGING_NAME/fixtures/"
  [[ -f "$ROOT/fixtures/helpers.ts" ]] && cp -a "$ROOT/fixtures/helpers.ts" "$stage/$STAGING_NAME/fixtures/"

  for pkg in core cli plugin; do
    mkdir -p "$stage/$STAGING_NAME/packages/$pkg"
    cp -a "$ROOT/packages/$pkg/package.json" "$stage/$STAGING_NAME/packages/$pkg/"
    [[ -f "$ROOT/packages/$pkg/tsconfig.json" ]] && cp -a "$ROOT/packages/$pkg/tsconfig.json" "$stage/$STAGING_NAME/packages/$pkg/"
    cp -a "$ROOT/packages/$pkg/src" "$stage/$STAGING_NAME/packages/$pkg/"
    find "$stage/$STAGING_NAME/packages/$pkg/src" -name '*.test.ts' -delete 2>/dev/null || true
    if [[ -d "$ROOT/packages/$pkg/dist" ]]; then
      cp -a "$ROOT/packages/$pkg/dist" "$stage/$STAGING_NAME/packages/$pkg/"
    else
      err "打包失败：缺少 packages/$pkg/dist"
      rm -rf "$stage"
      return 1
    fi
  done

  chmod +x "$stage/$STAGING_NAME/START.sh"
  [[ -f "$stage/$STAGING_NAME/scripts/dev-preview.mjs" ]] && chmod +x "$stage/$STAGING_NAME/scripts/dev-preview.mjs"

  (cd "$stage" && zip -qr "$archive" "$STAGING_NAME")
  rm -rf "$stage"

  ok "已生成：$archive"
  echo
  info "使用方式（无需移动路径）："
  cat <<EOF
  unzip $(basename "$archive")
  cd $STAGING_NAME
  ./START.sh          # 选「安装」→「本地开发预览」（安装不再编译）
EOF
}

do_preview() {
  echo
  info "=== 本地开发预览（插件 UI · 热重载）==="
  ensure_node || return 1

  if [[ ! -d "$ROOT/node_modules" ]]; then
    warn "尚未安装依赖，先执行菜单「安装」…"
    do_install || return 1
  fi

  if [[ ! -f "$ROOT/scripts/dev-preview.mjs" ]]; then
    err "缺少 scripts/dev-preview.mjs"
    return 1
  fi

  # 开发预览：若 dist 缺失或落后于 src，先编译插件（不改安装包流程）
  local need_build=0
  if [[ ! -f "$ROOT/packages/plugin/dist/ui/shell.js" ]]; then
    need_build=1
  elif [[ "$ROOT/packages/plugin/src/ui/shell.ts" -nt "$ROOT/packages/plugin/dist/ui/shell.js" ]] \
    || [[ "$ROOT/packages/plugin/src/ui/boxEdit.ts" -nt "$ROOT/packages/plugin/dist/ui/boxEdit.js" ]]; then
    need_build=1
  fi
  if (( need_build )); then
    info "源码新于 dist，编译插件 UI…"
    npm run build -w @frontendengineer/plugin || return 1
  fi
  if [[ ! -f "$ROOT/packages/editor/dist/app/fe-onlook-editor.js" ]] \
    || [[ "$ROOT/packages/editor/src/app/EditorApp.tsx" -nt "$ROOT/packages/editor/dist/app/fe-onlook-editor.js" ]]; then
    info "编译 Onlook 编辑器 UI…"
    npm run build:editor-ui || return 1
  fi

  info "http://127.0.0.1:${PREVIEW_PORT}/ （Onlook 编辑器；Ctrl+C 结束）"
  node "$ROOT/scripts/dev-preview.mjs" "$PREVIEW_PORT"
}

show_menu() {
  clear 2>/dev/null || true
  cat <<EOF
${c_bold}frontendengineer${c_reset}  v${VERSION}
${c_dim}工作目录：$ROOT${c_reset}

  ${c_bold}1)${c_reset} 安装 / 自动更新（需要解压构建的安装包）
  ${c_bold}2)${c_reset} 构建安装包
  ${c_bold}3)${c_reset} 【开发】本地预览（插件界面）
  ${c_bold}0)${c_reset} 退出

EOF
  read -r -p "请选择 [0-3]: " choice
  case "${choice:-}" in
    1) do_install; pause ;;
    2) do_pack; pause ;;
    3) do_preview; pause ;;
    0) exit 0 ;;
    *) warn "无效选项"; pause ;;
  esac
}

main() {
  if [[ "${1:-}" == "--install" ]]; then do_install; exit $?; fi
  if [[ "${1:-}" == "--pack" ]]; then do_pack; exit $?; fi
  if [[ "${1:-}" == "--preview" ]]; then do_preview; exit $?; fi

  while true; do
    show_menu
  done
}

main "$@"
