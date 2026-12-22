import { useEffect, useState } from "react";

// Keyboard keycap. Renders the raised .kbd chip and picks the label the
// reader's platform actually uses: Ctrl on Windows/Linux, Cmd (⌘) on Mac.
// For a single key, pass children: <Kbd>Esc</Kbd>.
export function Kbd({ mod, children }) {
  const [isMac, setIsMac] = useState(false);

  useEffect(function () {
    if (typeof navigator === "undefined") return;
    const mac = typeof navigator.platform === "string"
      ? /mac|iphone|ipad|ipod/i.test(navigator.platform)
      : /mac|iphone|ipad|ipod/i.test(navigator.userAgent || "");
    setIsMac(mac);
  }, []);

  if (mod) {
    return (
      <span className="inline-flex items-center gap-1">
        <kbd className="kbd">{isMac ? "Cmd" : "Ctrl"}</kbd>
        <kbd className="kbd">{mod}</kbd>
      </span>
    );
  }
  return <kbd className="kbd">{children}</kbd>;
}
