import { type ComponentType, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Linking, TurboModuleRegistry, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { shouldBlock } from "@/lib/browser/blocker";

import type { PageHandle, PageViewProps } from "./PageView.shared";

// The page view is a native part: an app installed before it was added does not have it yet.
const available = TurboModuleRegistry.get("RNCWebViewModule") != null;
type WebHandle = { goBack(): void; goForward(): void; reload(): void; stopLoading(): void; injectJavaScript(js: string): void };
type WebProps = import("react-native-webview").WebViewProps & { ref?: Ref<WebHandle> };
const WebView: ComponentType<WebProps> | null = available
  ? ((require("react-native-webview") as { WebView: unknown }).WebView as ComponentType<WebProps>)
  : null;

const DESKTOP_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";

function Notice({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-stack bg-background px-margin">
      <Text className="text-center text-[22px] font-bold">{title}</Text>
      <Text className="text-center text-[15px] text-muted-foreground">{body}</Text>
      {action && onAction ? (
        <Button className="mt-item" onPress={onAction}>
          {action}
        </Button>
      ) : null}
    </View>
  );
}

export function PageView({ ref, ...p }: PageViewProps & { ref?: Ref<PageHandle> }) {
  const web = useRef<WebHandle>(null);
  const latest = useRef(p);
  latest.current = p;
  const [uri, setUri] = useState(p.url);
  useEffect(() => {
    setUri(latest.current.url);
  }, [p.loadSeq]);

  useImperativeHandle(ref, () => ({
    goBack: () => web.current?.goBack(),
    goForward: () => web.current?.goForward(),
    reload: () => web.current?.reload(),
    stop: () => web.current?.stopLoading(),
    run: (js) => web.current?.injectJavaScript(js),
  }));

  if (!WebView) {
    return (
      <Notice
        title="Update needed to open pages"
        body="This copy of Nova was installed before it could show websites. Install the latest version, then open it again."
      />
    );
  }

  return (
    <WebView
      ref={web}
      style={{ flex: 1 }}
      source={{ uri }}
      incognito={p.isPrivate}
      userAgent={p.desktop ? DESKTOP_UA : undefined}
      injectedJavaScriptBeforeContentLoaded={p.script}
      injectedJavaScriptForMainFrameOnly={false}
      allowsBackForwardNavigationGestures
      allowsInlineMediaPlayback
      pullToRefreshEnabled
      setSupportMultipleWindows={false}
      onNavigationStateChange={(n) =>
        p.onState({ url: n.url, title: n.title, canGoBack: n.canGoBack, canGoForward: n.canGoForward, loading: n.loading })
      }
      onLoadProgress={(e) => p.onProgress(e.nativeEvent.progress)}
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data) as { nova?: string; ads?: number; trackers?: number; index?: number; count?: number };
          if (m.nova === "blocked") p.onBlocked(Number(m.ads) || 0, Number(m.trackers) || 0);
          if (m.nova === "find") p.onFind?.(Number(m.index) || 0, Number(m.count) || 0);
        } catch {
          // A page's own message, not ours.
        }
      }}
      onShouldStartLoadWithRequest={(req) => {
        const url = req.url;
        if (/^(about|data|blob):/i.test(url)) return true;
        if (!/^https?:/i.test(url)) {
          // Phone numbers, mail and app links go to the app that handles them.
          Linking.openURL(url).catch(() => {});
          return false;
        }
        const kind = shouldBlock(url, { ads: p.blockAds, trackers: p.blockTrackers });
        // A tracker's own website can still be visited on purpose; an ad host never is.
        if (kind === "ad" || (kind === "tracker" && req.isTopFrame === false)) {
          p.onBlocked(kind === "ad" ? 1 : 0, kind === "tracker" ? 1 : 0);
          return false;
        }
        return true;
      }}
      renderError={() => (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
          <Notice
            title="This page didn't open"
            body="Check the address and your internet connection, then try again."
            action="Try again"
            onAction={() => web.current?.reload()}
          />
        </View>
      )}
    />
  );
}
