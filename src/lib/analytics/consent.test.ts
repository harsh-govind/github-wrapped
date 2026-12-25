import assert from "node:assert/strict";
import { test } from "node:test";

import { decide, needsConsent } from "@/lib/analytics/consent";

test("asks first in Europe, and when the place is unclear", () => {
  for (const zone of [
    "Europe/Berlin",
    "Europe/London",
    "Europe/Zurich",
    "Atlantic/Reykjavik",
    "Asia/Nicosia",
    "Indian/Reunion",
    "UTC",
    "Etc/GMT",
    undefined,
  ])
    assert.equal(needsConsent(zone), true, zone);
  for (const zone of ["Asia/Kolkata", "America/New_York", "Asia/Tokyo"])
    assert.equal(needsConsent(zone), false, zone);
});

test("nothing runs before a yes in Europe, and a no counts everywhere", () => {
  assert.deepEqual(decide(null, "Europe/Paris"), {
    isAllowed: false,
    isAsking: true,
  });
  assert.equal(decide("granted", "Europe/Paris").isAllowed, true);
  assert.deepEqual(decide("denied", "Asia/Kolkata"), {
    isAllowed: false,
    isAsking: false,
  });
  assert.equal(decide(null, "Asia/Kolkata").isAllowed, true);
});
