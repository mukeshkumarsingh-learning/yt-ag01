window.L02_SCENARIO = {
  "id": "L02",
  "title": "Read a controller trace: a failed lookup and a fallback",
  "provenance": "SIM-A",
  "goal": {
    "text": "Find an available meeting room for 6 people on Tuesday 10:00-11:00 and draft a booking.",
    "min_capacity": 6,
    "slot": "Tuesday 10:00-11:00"
  },
  "max_steps": 8,
  "environment": {
    "rooms": [
      {
        "name": "Cedar",
        "capacity": 8
      },
      {
        "name": "Willow",
        "capacity": 6
      },
      {
        "name": "Atlas",
        "capacity": 12
      },
      {
        "name": "Birch",
        "capacity": 4
      }
    ],
    "availability": {
      "Tuesday 09:00-10:00": {
        "Cedar": "free",
        "Willow": "busy",
        "Atlas": "free",
        "Birch": "free"
      },
      "Tuesday 10:00-11:00": {
        "Cedar": "timeout",
        "Willow": "free",
        "Atlas": "busy",
        "Birch": "free"
      },
      "Tuesday 14:00-15:00": {
        "Cedar": "busy",
        "Willow": "timeout",
        "Atlas": "free",
        "Birch": "busy"
      }
    },
    "slots": [
      "Tuesday 09:00-10:00",
      "Tuesday 10:00-11:00",
      "Tuesday 14:00-15:00"
    ]
  },
  "revision": "r02"
};
