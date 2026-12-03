import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceBalls, findClosestPair } from "../src/utils/lab9.ts";

test("closest pair finds the global minimum with vertical splits and duplicates", () => {
    const points = [
        { x: -5, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 0.2 },
        { x: 4, y: 0 },
        { x: 8, y: 2 },
    ];

    assert.deepEqual(findClosestPair(points), {
        firstIndex: 1,
        secondIndex: 2,
        distance: 0.2,
    });
    assert.equal(findClosestPair([{ x: 0, y: 0 }]), null);
});

test("closest pair agrees with a brute-force search on a deterministic point set", () => {
    const points = Array.from({ length: 80 }, (_, index) => ({
        x: ((index * 37) % 101) - 50,
        y: ((index * 61) % 97) - 48,
    }));
    let expectedDistance = Infinity;

    for (let first = 0; first < points.length; first += 1) {
        for (let second = first + 1; second < points.length; second += 1) {
            expectedDistance = Math.min(
                expectedDistance,
                Math.hypot(
                    points[first].x - points[second].x,
                    points[first].y - points[second].y,
                ),
            );
        }
    }

    assert.equal(findClosestPair(points)?.distance, expectedDistance);
});

test("closest balls reverse velocities when closing and separate on collision", () => {
    const balls = [
        { id: 0, x: 0, y: 0, vx: 1, vy: 0 },
        { id: 1, x: 0.7, y: 0, vx: -1, vy: 0 },
    ];

    const result = advanceBalls(balls, 0, 0.4, {
        left: -2,
        right: 2,
        bottom: -2,
        top: 2,
    });

    assert.equal(result.collision, true);
    assert.ok(result.balls[0].x < 0);
    assert.ok(result.balls[1].x > 0.7);
    assert.equal(result.balls[0].vx, -1);
    assert.equal(result.balls[1].vx, 1);
    assert.deepEqual(balls[0], { id: 0, x: 0, y: 0, vx: 1, vy: 0 });
});

test("a ball reflects from the rectangle while keeping its center inside the wall", () => {
    const result = advanceBalls(
        [{ id: 0, x: 1.4, y: 0, vx: 2, vy: 1 }],
        0.1,
        0.5,
        { left: -2, right: 2, bottom: -2, top: 2 },
    );

    assert.equal(result.balls[0].x, 1.5);
    assert.equal(result.balls[0].vx, -2);
    assert.equal(result.balls[0].vy, 1);
});

test("a ball reflects from a horizontal wall without changing horizontal speed", () => {
    const result = advanceBalls(
        [{ id: 0, x: 0, y: 1.4, vx: 1, vy: 2 }],
        0.1,
        0.5,
        { left: -2, right: 2, bottom: -2, top: 2 },
    );

    assert.equal(result.balls[0].y, 1.5);
    assert.equal(result.balls[0].vx, 1);
    assert.equal(result.balls[0].vy, -2);
});
