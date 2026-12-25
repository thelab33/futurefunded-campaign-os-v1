"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "./CanvasIcons";
import { BrandOwnership } from "./BrandOwnership";
import { containHomeDialogFocus } from "./HomeInquiry";
import { Tour } from "./PlatformTour";
import LowerCommercialBand from "./LowerCommercialBand";
import Capabilities42 from "./Capabilities42";
import { Partner44 } from "./Commercial44";
import s from "./HomeConsolidated.module.css";

function OrganizerExplorer({ draft, example, selected, select, edit, close }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";
    dialog.querySelector("[data-explorer-close]")?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  function leave(action) {
    close();
    requestAnimationFrame(action);
  }

  return (
    <dialog
      ref={ref}
      className={s.explorer}
      data-organizer-explorer="01"
      aria-labelledby="organizer-explorer-title"
      aria-modal="true"
      onCancel={event => {
        event.preventDefault();
        close();
      }}
      onKeyDown={event => {
        if (event.target.closest("dialog") === event.currentTarget) {
          containHomeDialogFocus(event);
        }
      }}
    >
      <header className={s.explorerHeader}>
        <div>
          <p className={s.eyebrow}>Optional product exploration</p>
          <h2 id="organizer-explorer-title">Explore organizer tools</h2>
          <p>Interactive sample · Nothing is saved, sent or published.</p>
        </div>
        <button type="button" data-explorer-close onClick={close} aria-label="Close organizer tools">
          <X size={20} />
        </button>
      </header>
      <div className={s.explorerContent}>
        <Tour
          key={example.id}
          draft={draft}
          example={example}
          selected={selected}
          select={select}
          idPrefix="explorer-"
          showTrust={false}
          edit={value => leave(() => edit(value))}
          onSupporterView={() =>
            leave(() => {
              const target = document.getElementById("gift-example");
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({ block: "start" });
            })
          }
        />
      </div>
    </dialog>
  );
}

export function HomeConsolidated({
  example,
  draft,
  selected,
  select,
  edit,
  faqKeys,
  request,
  community,
  onSupporterView,
  onSelectExample,
  capabilities42 = false
}) {
  const [exploring, setExploring] = useState(false);

  return (
    <>
      {community}
      {capabilities42 ? (
        <Capabilities42 explore={() => setExploring(true)} />
      ) : (
        <section data-r044-product-tour="" id="product-tour" tabIndex={-1} aria-labelledby="product-tour-title">
          <div data-r059-tour-sticky="">
            <h2 id="product-tour-title">Create, engage and manage.</h2>
            <Tour
              key={example.id}
              draft={draft}
              example={example}
              selected={selected}
              select={select}
              edit={edit}
              idPrefix="inline-"
              compact
              showTrust={false}
              onSupporterView={onSupporterView}
            />
          </div>
        </section>
      )}
      <BrandOwnership
        request={request}
        onSelectExample={onSelectExample}
        explore={() => setExploring(true)}
      />
      <LowerCommercialBand
        onStudio={() => edit("identity")}
        onWalkthrough={() => request("Walkthrough request")}
      />
      <Partner44 request={request} faqKeys={faqKeys} />
      {exploring && (
        <OrganizerExplorer
          draft={draft}
          example={example}
          selected={selected}
          select={select}
          edit={edit}
          close={() => setExploring(false)}
        />
      )}
    </>
  );
}

