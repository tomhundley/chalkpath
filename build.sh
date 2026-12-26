#!/bin/zsh
set -eu
umask 077
cd "$(dirname "$0")"
stop(){ echo "$1" >&2;exit 1 }
# CHALKPATH_TEST=1 makes a separate app with its own identifier, preferences and drawing folder.
case "${CHALKPATH_TEST:-0}" in
 0) test=0;id=io.github.tomhundley.chalkpath;;
 1) test=1;id=io.github.tomhundley.chalkpath.qa;;
 *) stop "Use CHALKPATH_TEST=1 for a test build, or 0 or nothing for the product.";;
esac
pkg="${CHALKPATH_APP:-$HOME/Applications/Chalkpath.app}"
dest="$pkg/Contents"
flags=()
if (( test ));then
 flags=(-D CHALKPATH_TEST)
 # Follow links and ignore case, as the Mac file system does.
 real="${(L)pkg:A}"
 for place in "$HOME/Applications" /Applications;do
  if [[ "$real" == "${(L)place:A}"/* ]];then stop "A test build must stay out of $place.";fi
 done
fi
# Never turn one kind of app into the other, and never leave parts of an old one behind.
if [[ -f "$dest/Info.plist" ]];then
 found="$(plutil -extract CFBundleIdentifier raw "$dest/Info.plist" || true)"
 if [[ "$found" != "$id" ]];then stop "$pkg holds another app ($found). Choose another place.";fi
fi
if (( test )) && [[ -e "$dest/MacOS/chalkpath-mcp" ]];then stop "$pkg contains a product connector. Choose another place.";fi
mkdir -p "$dest/MacOS" "$dest/Resources"
xcrun swiftc -swift-version 5 -O $flags -framework AppKit -framework WebKit src/main.swift -o "$dest/MacOS/Chalkpath"
# The connector always talks to the installed app, so a test build leaves it out.
if (( ! test ));then
 xcrun swiftc -swift-version 5 -O src/connector.swift -o "$dest/MacOS/chalkpath-mcp"
 codesign --force --sign - "$dest/MacOS/chalkpath-mcp"
fi
cp src/settings.js src/settings.css src/handoff.js src/walk.js src/tour.js src/walk.css src/connect.js src/connect.css src/index.html src/motion.js src/diagrams.js src/diagrams.css src/style.css src/library.css src/library.js src/surface.js src/letter.js src/book.js src/reader.js "$dest/Resources/"
cp src/Info.plist "$dest/"
if (( test ));then
 plutil -replace CFBundleIdentifier -string "$id" "$dest/Info.plist"
 plutil -replace CFBundleName -string "Chalkpath QA" "$dest/Info.plist"
 plutil -replace CFBundleDisplayName -string "Chalkpath QA" "$dest/Info.plist"
fi
if [[ -f src/Icon.icns ]];then cp src/Icon.icns "$dest/Resources/";fi
codesign --force --sign - "$pkg"
codesign --verify --strict "$pkg"
