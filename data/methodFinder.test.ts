import { expect, it } from "vitest";
import { experience, findMethods, goals, times } from "./methodFinder";
import { methods } from "./methods";

it("offers two distinct, explained options within the time budget for every combination", () => {
  const first = new Set<string>();
  goals.forEach((goal, g) =>
    times.forEach(({ minutes }, t) =>
      experience.forEach((_, e) => {
        const results = findMethods([g, t, e]);
        expect(new Set(results.map((r) => r.method.id)).size).toBe(2);
        first.add(results[0].method.id);
        for (const { method, reason } of results) {
          expect(goal.choices.some(([id]) => method.id === id)).toBe(true);
          expect(parseInt(method.detail!.duration, 10)).toBeLessThanOrEqual(minutes);
          expect(reason.trim()).toBeTruthy();
        }
      }),
    ),
  );
  expect(first).toEqual(new Set(methods.map((m) => m.id)));
});

it("uses time and experience to refine the goal without requiring study data", () => {
  const ids = (...answers: number[]) => findMethods(answers).map((r) => r.method.id);
  expect(ids(2, 2)).toEqual([]);
  expect(ids(2, 2, 1)).toEqual(["inductive", "coma"]);
  expect(ids(2, 0, 1)).toEqual(["hear", "read"]);
  expect(ids(3, 3, 0)).toEqual(["oia", "coma"]);
  expect(ids(3, 3, 1)).toEqual(["coma", "oia"]);
});
