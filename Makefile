.PHONY: build dmg run

run:
	wails dev

build:
	wails build

dmg:
	create-dmg \
      --volname "Jungled Installer" \
      --volicon "build/assets/appicon.icns" \
      --background "build/assets/background.jpg" \
      --window-pos 200 120 \
      --window-size 800 500 \
      --icon-size 100 \
      --icon "Jungled.app" 200 190 \
      --hide-extension "Jungled.app" \
      --app-drop-link 600 190 \
      "build/bin/Jungled.dmg" \
      "build/bin/"
