import { useCallback, useEffect, useState } from "react";
import { dismissTip, isTipDismissed, type TipId } from "@/lib/tips";

interface UseTipOptions {
  delay?: number;
  enabled?: boolean;
}

export function useTip(id: TipId, { delay = 700, enabled = true }: UseTipOptions = {}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || isTipDismissed(id)) return;
    const timer = window.setTimeout(() => setVisible(true), delay);
    return () => window.clearTimeout(timer);
  }, [id, delay, enabled]);

  const dismiss = useCallback(() => {
    dismissTip(id);
    setVisible(false);
  }, [id]);

  return { visible, dismiss };
}
