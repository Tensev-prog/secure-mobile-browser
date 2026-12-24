import { createElement, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { View } from "react-native";

import { hostOf } from "@/lib/browser/url";

import type { PageHandle, PageViewProps } from "./PageView.shared";

// In a browser the page sits in a frame: it can show a site, but cannot block requests or step through its history.
export function PageView({ ref, ...p }: PageViewProps & { ref?: Ref<PageHandle> }) {
  const latest = useRef(p);
  latest.current = p;
  const [uri, setUri] = useState(p.url);
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    setUri(latest.current.url);
  }, [p.loadSeq]);

  const report = (loading: boolean) =>
    latest.current.onState({ url: uri, title: hostOf(uri), canGoBack: false, canGoForward: false, loading });

  useEffect(() => {
    report(true);
    latest.current.onProgress(0.3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri, nonce]);

  useImperativeHandle(ref, () => ({
    goBack: () => {},
    goForward: () => {},
    reload: () => setNonce((n) => n + 1),
    stop: () => report(false),
    // A framed page from another site cannot be searched or scripted.
    run: () => latest.current.onFind?.(0, 0),
  }));

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      {createElement("iframe", {
        key: `${uri}#${nonce}`,
        src: uri,
        title: hostOf(uri),
        style: { flex: 1, width: "100%", height: "100%", border: 0 },
        onLoad: () => {
          latest.current.onProgress(1);
          report(false);
        },
      })}
    </View>
  );
}
