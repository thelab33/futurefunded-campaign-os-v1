export const missions = {
  arts: Object.freeze([
    "Arts & culture",
    8400,
    12000,
    92,
    "clay for new artists",
    "glazes and kiln time",
    "a community workshop",
    62,
    35
  ]),
  school: Object.freeze([
    "Schools & PTAs",
    5720,
    9000,
    78,
    "classroom supplies",
    "a set of paints",
    "shared learning kits",
    58,
    35
  ]),
  civic: Object.freeze([
    "Civic & government",
    12500,
    18000,
    164,
    "garden tools",
    "planting supplies",
    "young shade trees",
    57,
    42
  ]),
  nonprofit: Object.freeze([
    "Nonprofits",
    6200,
    10000,
    81,
    "fresh produce",
    "pantry supplies",
    "neighborhood meals",
    52,
    50
  ]),
  community: Object.freeze([
    "Churches & faith",
    3100,
    6000,
    49,
    "meal ingredients",
    "garden supplies",
    "shared kitchen equipment",
    57,
    39
  ]),
  teams: Object.freeze([
    "Teams & clubs",
    11850,
    20000,
    143,
    "hydration",
    "game-day meals",
    "practice court rentals",
    63,
    34
  ])
};

missions.faith = missions.community;
Object.freeze(missions);

