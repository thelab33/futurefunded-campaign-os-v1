"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function CampaignGivingAction({
  enabled, amount, note, children,
}: {
  enabled: boolean;
  amount: string;
  note: string;
  children: ReactNode;
}) {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setTarget(enabled ? document.querySelector<HTMLElement>(
      "#campaign-detail-dialog [data-r10-giving-footer]"
    ) : null);
  }, [enabled]);

  if (!enabled) return <>{children}</>;

  const action = (
    <div data-r10-giving-action>
      <div data-r10-action-summary>
        <span>{note}</span>
        <strong>{amount}</strong>
      </div>
      {children}
    </div>
  );

  return target ? createPortal(action, target) : action;
}
