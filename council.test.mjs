import assert from "node:assert/strict";
import { trigger, allowance, policy } from "./app/council.ts";
assert.equal(trigger({ rejections: 1 }), undefined);
assert.equal(trigger({ rejections: 2 }), "dispute");
assert.equal(trigger({ contractConflict: true }), "dispute");
assert.equal(trigger({ needs_decision: {} }), "decision");
assert.equal(trigger({ milestone: true }), "milestone");
policy.setState({ plan: true, manual: false });
assert.equal(trigger({ kind: "plan" }), "plan");
assert.equal(trigger({ kind: "manual" }), undefined);
assert.equal(trigger({ kind: "scope" }), "scope");
const b = allowance(8);
for (let i = 0; i < 6; i++) assert.ok(b.take(2));
assert.ok(!b.take(2) && b.take(1) && b.take() && !b.take());
import { withinMandate } from "./app/council.ts";
const clear = {
  changesScope: false,
  changesBudget: false,
  changesDelivery: false,
};
assert.ok(withinMandate("dispute", clear));
for (const key of Object.keys(clear))
  assert.ok(!withinMandate("decision", { ...clear, [key]: true }));
for (const kind of ["manual", "scope"]) assert.ok(!withinMandate(kind, clear));
assert.ok(!withinMandate("decision"));
console.log("Meeting trigger, budget and mandate checks passed");
