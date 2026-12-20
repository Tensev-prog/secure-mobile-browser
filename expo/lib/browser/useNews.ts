import { useCallback, useEffect, useRef, useState } from "react";

import { parseFeed, type Story, type TopicId, topics } from "./news";

type Feed = { status: "loading" | "ok" | "failed"; stories: Story[] };

// Kept while the app is open, so going back to the home screen shows the news at once.
const cache = new Map<TopicId, { at: number; stories: Story[] }>();
const FRESH = 10 * 60 * 1000;
let lastTopic: TopicId = "top";

const fromCache = (id: TopicId): Feed => {
  const hit = cache.get(id);
  return hit ? { status: "ok", stories: hit.stories } : { status: "loading", stories: [] };
};

async function fetchStories(id: TopicId): Promise<Story[]> {
  const topic = topics.find((t) => t.id === id) ?? topics[0];
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 12000);
  try {
    const res = await fetch(topic.feed, { signal: stop.signal });
    if (!res.ok) throw new Error("feed");
    const stories = parseFeed(await res.text());
    if (!stories.length) throw new Error("empty");
    return stories;
  } finally {
    clearTimeout(timer);
  }
}

/** The news for the chosen topic. Nothing is fetched while `enabled` is false (a private tab). */
export function useNews(enabled: boolean) {
  const [topic, setTopicState] = useState<TopicId>(lastTopic);
  const [feed, setFeed] = useState<Feed>(() => fromCache(lastTopic));
  const [refreshing, setRefreshing] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async (id: TopicId, force: boolean) => {
    const hit = cache.get(id);
    if (!force && hit && Date.now() - hit.at < FRESH) {
      setFeed({ status: "ok", stories: hit.stories });
      return;
    }
    const mine = ++seq.current;
    if (!hit) setFeed({ status: "loading", stories: [] });
    try {
      const stories = await fetchStories(id);
      cache.set(id, { at: Date.now(), stories });
      if (mine === seq.current) setFeed({ status: "ok", stories });
    } catch {
      // What was already showing stays; only an empty list turns into the failure message.
      if (mine === seq.current && !cache.get(id)) setFeed({ status: "failed", stories: [] });
    }
  }, []);

  useEffect(() => {
    if (enabled) void load(topic, false);
  }, [enabled, topic, load]);

  return {
    topic,
    ...feed,
    refreshing,
    setTopic: (id: TopicId) => {
      lastTopic = id;
      setFeed(fromCache(id));
      setTopicState(id);
    },
    retry: () => void load(topic, true),
    refresh: async () => {
      setRefreshing(true);
      await load(topic, true);
      setRefreshing(false);
    },
  };
}
