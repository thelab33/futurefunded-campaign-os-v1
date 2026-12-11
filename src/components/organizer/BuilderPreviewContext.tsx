"use client";
import { createContext, useContext } from "react";
import type { MediaSlot, PrivateMediaSlots } from "@/domain/organizer/campaign-media";
export const BuilderPreviewContext = createContext<{update: (section: "brand" | "identity", value: object) => void; media: (slot: MediaSlot, value: PrivateMediaSlots[MediaSlot]) => void} | null>(null);
export const useBuilderPreview = () => useContext(BuilderPreviewContext);
