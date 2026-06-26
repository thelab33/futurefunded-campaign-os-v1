"use client";

import { useMemo, useState } from "react";

type CampaignActionsProps = {
  campaignUrl: string;
  orgName: string;
};

const presetAmounts = [25, 50, 100, 250];

export function CampaignActions({ campaignUrl, orgName }: CampaignActionsProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [amount, setAmount] = useState(50);
  const [copied, setCopied] = useState(false);

  const donateUrl = useMemo(() => {
    const configured = process.env.NEXT_PUBLIC_DEMO_DONATE_URL;
    if (configured) return configured;
    return `#checkout-${amount}`;
  }, [amount]);

  async function copyCampaignLink() {
    try {
      await navigator.clipboard.writeText(campaignUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <div className="ffos-actions" aria-label="Campaign actions">
        <button className="ffos-button ffos-button--primary" type="button" onClick={() => setDrawerOpen(true)}>
          Give securely
        </button>
        <button className="ffos-button ffos-button--ghost" type="button" onClick={copyCampaignLink}>
          {copied ? "Link copied" : "Share campaign"}
        </button>
      </div>

      <div className="ffos-mobile-dock" aria-label="Mobile campaign actions">
        <span>
          <strong>59%</strong>
          <small>funded</small>
        </span>
        <button className="ffos-button ffos-button--primary" type="button" onClick={() => setDrawerOpen(true)}>
          Give now
        </button>
      </div>

      {drawerOpen ? (
        <div className="ffos-drawer" role="dialog" aria-modal="true" aria-labelledby="ffos-drawer-title">
          <button className="ffos-drawer__scrim" type="button" aria-label="Close checkout" onClick={() => setDrawerOpen(false)} />
          <section className="ffos-drawer__panel">
            <div className="ffos-drawer__top">
              <div>
                <p className="ffos-eyebrow">Secure giving console</p>
                <h2 id="ffos-drawer-title">Choose support for {orgName}.</h2>
              </div>
              <button className="ffos-icon-button" type="button" onClick={() => setDrawerOpen(false)} aria-label="Close checkout">
                ×
              </button>
            </div>

            <div className="ffos-amount-grid" aria-label="Donation amount">
              {presetAmounts.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={value === amount ? "is-active" : ""}
                  onClick={() => setAmount(value)}
                  aria-pressed={value === amount}
                >
                  <strong>${value}</strong>
                  <span>{value === 250 ? "Travel boost" : value === 100 ? "Gym time" : value === 50 ? "Gear gap" : "Meals"}</span>
                </button>
              ))}
            </div>

            <label className="ffos-field">
              <span>Receipt email</span>
              <input type="email" placeholder="name@example.com" />
            </label>

            <div className="ffos-drawer__summary">
              <span>Today’s gift</span>
              <strong>${amount}</strong>
            </div>

            <a className="ffos-button ffos-button--primary ffos-button--full" href={donateUrl}>
              Continue securely
            </a>
            <p className="ffos-disclaimer">
              Prototype checkout shell. Wire this button to Stripe Checkout Sessions or Payment Element before taking live donations.
            </p>
          </section>
        </div>
      ) : null}
    </>
  );
}
