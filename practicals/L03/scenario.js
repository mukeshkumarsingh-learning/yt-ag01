window.L03_DATA = {
  "id": "L03",
  "revision": "r01",
  "task": {
    "text": "Prepare a printable handout for the Saturday seed-saving workshop, using the Large-Print template.",
    "requested_template": "Large-Print",
    "approved_alternate": "Standard",
    "required_fields": [
      "title",
      "date",
      "room",
      "access_note"
    ],
    "details": {
      "title": "Seed Saving Basics",
      "date": "Saturday 14:00",
      "room": "Willow Room",
      "access_note": "Step-free entrance on the east side"
    }
  },
  "limits": {
    "max_steps": 14,
    "read_retries": 1,
    "max_replans": 2
  },
  "templates": [
    {
      "name": "Large-Print",
      "fields": [
        "title",
        "date",
        "room",
        "access_note"
      ]
    },
    {
      "name": "Standard",
      "fields": [
        "title",
        "date",
        "room"
      ]
    },
    {
      "name": "Plain-Access",
      "fields": [
        "title",
        "date",
        "room",
        "access_note"
      ]
    },
    {
      "name": "Compact-Access",
      "fields": [
        "title",
        "date",
        "room",
        "access_note"
      ]
    },
    {
      "name": "Poster",
      "fields": [
        "title",
        "date",
        "access_note"
      ]
    }
  ],
  "scenarios": [
    {
      "id": "A",
      "mode": "SIM-A",
      "title": "Requested template unavailable; suitable alternatives exist",
      "status": {
        "Large-Print": "unavailable",
        "Standard": "available",
        "Plain-Access": "available",
        "Compact-Access": "available",
        "Poster": "available"
      }
    },
    {
      "id": "B",
      "mode": "SIM-A",
      "title": "Requested template unavailable; no alternative keeps every required field",
      "status": {
        "Large-Print": "unavailable",
        "Standard": "available",
        "Plain-Access": "unavailable",
        "Compact-Access": "unavailable",
        "Poster": "available"
      }
    },
    {
      "id": "C",
      "mode": "SIM-A",
      "title": "Requested template available (no problems)",
      "status": {
        "Large-Print": "available",
        "Standard": "available",
        "Plain-Access": "available",
        "Compact-Access": "available",
        "Poster": "available"
      }
    },
    {
      "id": "D",
      "mode": "SIM-B",
      "title": "Like A, with seeded timeouts and a seeded listing order",
      "status": {
        "Large-Print": "unavailable",
        "Standard": "available",
        "Plain-Access": "available",
        "Compact-Access": "available",
        "Poster": "available"
      },
      "seeded": {
        "timeout_chance": 0.3,
        "shuffle_listing": true
      }
    }
  ]
};
