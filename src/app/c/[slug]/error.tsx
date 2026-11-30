"use client";
export default function CampaignUnavailable({ retry }: { retry: () => void }) {
  return <main style={{ maxWidth: 720, margin: "4rem auto", padding: "0 1.5rem" }}>
    <h1>Campaign temporarily unavailable</h1>
    <p>Please try again in a moment.</p>
    <button type="button" onClick={retry} style={{ minHeight: 44 }}>Try again</button>
  </main>;
}
