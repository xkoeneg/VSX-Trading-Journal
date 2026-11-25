import { useState } from "react";
import { DEFAULT_BROKER_OFFSET, parseBrokerOffset, type BrokerOffset } from "@/lib/broker-time";
import { BROKER_TIME_KEY as KEY, rememberPreference } from "@/lib/preferences";

function load(): BrokerOffset {
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === null ? DEFAULT_BROKER_OFFSET : parseBrokerOffset(saved);
  } catch {
    return DEFAULT_BROKER_OFFSET;
  }
}

/** The broker server's clock (GMT+3 until you change it) that report times are read in. Remembered with your account (this browser keeps a copy). */
export function useBrokerTime(): [BrokerOffset, (offset: BrokerOffset) => void] {
  const [offset, setOffset] = useState(load);
  const set = (next: BrokerOffset) => {
    setOffset(next);
    rememberPreference(KEY, String(next));
  };
  return [offset, set];
}
