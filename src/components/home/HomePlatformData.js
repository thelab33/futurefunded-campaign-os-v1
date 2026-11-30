import { organizations } from "./HomeFlagshipData";

export const sampleIds = ["school", "nonprofit", "arts"];
export const workflows = [
  {
    id: "story",
    label: "Campaign story",
    number: "01",
    description: "Give the mission a voice.",
  },
  {
    id: "brand",
    label: "Organization identity",
    number: "02",
    description: "Make the experience yours.",
  },
  {
    id: "priorities",
    label: "Funding priorities",
    number: "03",
    description: "Give every ask a purpose.",
  },
  {
    id: "updates",
    label: "Community updates",
    number: "04",
    description: "Keep the story moving.",
  },
];
export function createMissionState() {
  return {
    selected: "school",
    workflow: "story",
    view: "edit",
    samples: Object.fromEntries(
      sampleIds.map((id) => {
        const org = organizations[id];
        return [
          id,
          {
            name: org.name,
            headline: org.headline,
            story: org.description,
            accent: "original",
            priorities: [...org.priorities],
            updates: [],
          },
        ];
      }),
    ),
  };
}
export function missionReducer(state, action) {
  if (action.type === "select" && sampleIds.includes(action.id))
    return { ...state, selected: action.id };
  if (
    action.type === "workflow" &&
    workflows.some((item) => item.id === action.id)
  )
    return { ...state, workflow: action.id };
  if (action.type === "view" && ["edit", "preview"].includes(action.view))
    return { ...state, view: action.view };
  if (action.type === "reset") return createMissionState();
  const sample = state.samples[state.selected];
  let next;
  if (
    action.type === "edit" &&
    ["name", "headline", "story"].includes(action.field)
  )
    next = { ...sample, [action.field]: action.value };
  if (
    action.type === "accent" &&
    ["original", "ember", "ink"].includes(action.value)
  )
    next = { ...sample, accent: action.value };
  if (
    action.type === "priority" &&
    organizations[state.selected].priorities.includes(action.value)
  )
    next = {
      ...sample,
      priorities: organizations[state.selected].priorities.filter((item) =>
        item === action.value
          ? action.checked
          : sample.priorities.includes(item),
      ),
    };
  if (action.type === "update")
    next = {
      ...sample,
      updates: [{ ...action.draft, id: action.id }, ...sample.updates].slice(
        0,
        6,
      ),
    };
  return next
    ? { ...state, samples: { ...state.samples, [state.selected]: next } }
    : state;
}
