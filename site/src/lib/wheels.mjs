// Wheel / lug / oil-filter specs.
//
// These figures (bolt pattern, lug-nut thread, wheel-nut torque, oil-filter part,
// oil drain-plug torque) are not part of the owner's-manual tyre table that the
// publish gate already validates. They live in a small curated file keyed by
// make/model with optional per-slug overrides so a single generation default is
// written once and reused for every model year. Nothing here is rendered as a
// number unless it is present in the data; a missing field falls back to a
// "Not yet verified" placeholder, never a leaked null (postbuild P0-N).
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.resolve(process.cwd(), 'data');
const RAW = JSON.parse(fs.readFileSync(path.join(DATA, 'wheel-specs.json'), 'utf8'));
const defaults = RAW.defaults || {};
const bySlug = RAW.bySlug || {};

const FIELDS = ['boltPattern', 'lugNutSize', 'wheelNutTorque', 'oilFilterPart', 'oilDrainBoltTorque'];

/**
 * Resolve the wheel/filter specs for a vehicle.
 * Precedence: primary-key slug override, then make/model default, then null.
 * Returns a plain object with the FIELDS keys (undefined when unknown) plus
 * `verified`, `source` and `note`.
 */
export function wheelSpecs(v) {
  if (!v) return null;
  const key = `${v.makeSlug}/${v.modelSlug}`;
  const def = defaults[key] || {};
  const over = bySlug[v.slug] || {};
  const merged = { ...def, ...over };
  if (!FIELDS.some(f => merged[f])) return null;
  return {
    ...merged,
    verified: over.verified ?? def.verified ?? false,
    source: over.source || def.source || null,
  };
}

/** True when at least one wheel/lug field is known for this vehicle. */
export function hasWheelSpecs(v) {
  const w = wheelSpecs(v);
  return !!w && FIELDS.some(f => w[f]);
}

/** True when at least one oil-filter field is known for this vehicle. */
export function hasOilFilter(v) {
  const w = wheelSpecs(v);
  return !!w && (w.oilFilterPart || w.oilDrainBoltTorque);
}
