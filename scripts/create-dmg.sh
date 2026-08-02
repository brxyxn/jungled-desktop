#!/bin/sh

set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PROJECT_DIR=$(dirname "$SCRIPT_DIR")

APP_NAME=${APP_NAME:-Jungled}
VOLUME_NAME=${VOLUME_NAME:-$APP_NAME}
BUILD_PLATFORM=${BUILD_PLATFORM:-darwin/universal}
WAILS_BUNDLE_NAME=${WAILS_BUNDLE_NAME:-jungled-desktop}
APP_PATH=${APP_PATH:-$PROJECT_DIR/build/bin/$WAILS_BUNDLE_NAME.app}
OUTPUT_PATH=${OUTPUT_PATH:-$PROJECT_DIR/build/bin/$APP_NAME.dmg}
SKIP_BUILD=0

usage() {
    cat <<'EOF'
Usage: scripts/create-dmg.sh [options]

Build the Wails macOS application and package it in a drag-to-Applications DMG.

Options:
  --skip-build          Package the existing .app without rebuilding it.
  --app PATH            Package a specific .app bundle.
  --output PATH         Write the DMG to PATH.
  --volume-name NAME    Set the mounted disk image name.
  -h, --help            Show this help.

Environment overrides:
  APP_NAME, APP_PATH, OUTPUT_PATH, VOLUME_NAME, BUILD_PLATFORM,
  WAILS_BUNDLE_NAME, WAILS_BIN
EOF
}

fail() {
    printf 'create-dmg: %s\n' "$1" >&2
    exit 1
}

while [ "$#" -gt 0 ]; do
    case "$1" in
        --skip-build)
            SKIP_BUILD=1
            ;;
        --app)
            [ "$#" -ge 2 ] || fail "--app requires a path"
            APP_PATH=$2
            shift
            ;;
        --output)
            [ "$#" -ge 2 ] || fail "--output requires a path"
            OUTPUT_PATH=$2
            shift
            ;;
        --volume-name)
            [ "$#" -ge 2 ] || fail "--volume-name requires a name"
            VOLUME_NAME=$2
            shift
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        *)
            fail "unknown option: $1"
            ;;
    esac
    shift
done

[ "$(uname -s)" = "Darwin" ] || fail "DMG creation requires macOS"
command -v hdiutil >/dev/null 2>&1 || fail "hdiutil is not available"
command -v ditto >/dev/null 2>&1 || fail "ditto is not available"

cd "$PROJECT_DIR"

if [ "$SKIP_BUILD" -eq 0 ]; then
    WAILS_BIN=${WAILS_BIN:-wails}
    command -v "$WAILS_BIN" >/dev/null 2>&1 || fail "wails is not available; install it or set WAILS_BIN"
    "$WAILS_BIN" build -platform "$BUILD_PLATFORM" -o "$APP_NAME" -trimpath
fi

[ -d "$APP_PATH" ] || fail "application bundle not found: $APP_PATH"
case "$APP_PATH" in
    *.app) ;;
    *) fail "application bundle must end in .app: $APP_PATH" ;;
esac

OUTPUT_DIR=$(dirname "$OUTPUT_PATH")
mkdir -p "$OUTPUT_DIR"

STAGING_DIR=$(mktemp -d "${TMPDIR:-/tmp}/jungled-dmg.XXXXXX")
cleanup() {
    if [ -n "${STAGING_DIR:-}" ] && [ -d "$STAGING_DIR" ]; then
        rm -R "$STAGING_DIR"
    fi
}
trap cleanup EXIT HUP INT TERM

STAGED_APP_NAME=$APP_NAME.app
ditto "$APP_PATH" "$STAGING_DIR/$STAGED_APP_NAME"
ln -s /Applications "$STAGING_DIR/Applications"

hdiutil create \
    -volname "$VOLUME_NAME" \
    -srcfolder "$STAGING_DIR" \
    -ov \
    -format UDZO \
    "$OUTPUT_PATH"

hdiutil verify "$OUTPUT_PATH"
printf 'Created %s\n' "$OUTPUT_PATH"
