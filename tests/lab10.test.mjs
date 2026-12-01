import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDelaunayTriangulation } from "../src/utils/lab10.ts";

const pointKey = (point) => `${point.x},${point.y}`;
const triangleKeys = (triangles) =>
    triangles
        .map((triangle) => triangle.map(pointKey).sort().join("|"))
        .sort();

test("Delaunay triangulation returns two triangles for a square", () => {
    const points = [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
    ];

    const triangles = buildDelaunayTriangulation(points);
    assert.equal(triangles.length, 2);
    assert.equal(triangleKeys(triangles).length, 2);
});

test("Delaunay triangulation excludes collinear sets and duplicates", () => {
    assert.deepEqual(
        buildDelaunayTriangulation([
            { x: 0, y: 0 },
            { x: 1, y: 1 },
            { x: 2, y: 2 },
        ]),
        [],
    );
    assert.deepEqual(
        buildDelaunayTriangulation([
            { x: 0, y: 0 },
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
        ]).length,
        1,
    );
});

test("Delaunay triangulation covers the point hull without duplicate edges", () => {
    const points = [
        { x: -5, y: -2 },
        { x: -3, y: 4 },
        { x: -1, y: -5 },
        { x: 0, y: 0 },
        { x: 2, y: 3 },
        { x: 4, y: -4 },
        { x: 6, y: 1 },
    ];
    const triangles = buildDelaunayTriangulation(points);
    assert.ok(triangles.length > 0);

    const edgeCounts = new Map();
    for (const triangle of triangles) {
        const edges = [
            [triangle[0], triangle[1]],
            [triangle[1], triangle[2]],
            [triangle[2], triangle[0]],
        ];
        for (const [first, second] of edges) {
            const key = [pointKey(first), pointKey(second)].sort().join("|");
            edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
        }
    }

    for (const count of edgeCounts.values()) {
        assert.ok(count === 1 || count === 2);
    }
});

test("Delaunay edges do not cross on a general point set", () => {
    const points = [
        { x: 7, y: -5 },
        { x: 1, y: -2 },
        { x: 8, y: 0 },
        { x: -7, y: -1 },
        { x: -3, y: 7 },
        { x: -2, y: -8 },
        { x: -6, y: 7 },
        { x: -1, y: -5 },
        { x: 1, y: 7 },
        { x: -4, y: -3 },
    ];
    const triangles = buildDelaunayTriangulation(points);
    const edges = [];
    const edgeSet = new Set();

    for (const triangle of triangles) {
        for (const [first, second] of [
            [triangle[0], triangle[1]],
            [triangle[1], triangle[2]],
            [triangle[2], triangle[0]],
        ]) {
            const key = [pointKey(first), pointKey(second)].sort().join("|");
            if (!edgeSet.has(key)) {
                edgeSet.add(key);
                edges.push([first, second]);
            }
        }
    }

    const cross = (a, b, c) =>
        (b.x - a.x) * (c.y - a.y) -
        (b.y - a.y) * (c.x - a.x);
    const isOnSegment = (a, b, c) =>
        Math.abs(cross(a, b, c)) < 1e-9 &&
        c.x >= Math.min(a.x, b.x) &&
        c.x <= Math.max(a.x, b.x) &&
        c.y >= Math.min(a.y, b.y) &&
        c.y <= Math.max(a.y, b.y);
    const doEdgesCross = ([a, b], [c, d]) => {
        const o1 = cross(a, b, c);
        const o2 = cross(a, b, d);
        const o3 = cross(c, d, a);
        const o4 = cross(c, d, b);

        if (
            ((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
            ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))
        ) {
            return true;
        }
        return (
            (Math.abs(o1) < 1e-9 && isOnSegment(a, b, c)) ||
            (Math.abs(o2) < 1e-9 && isOnSegment(a, b, d)) ||
            (Math.abs(o3) < 1e-9 && isOnSegment(c, d, a)) ||
            (Math.abs(o4) < 1e-9 && isOnSegment(c, d, b))
        );
    };

    for (let i = 0; i < edges.length; i += 1) {
        for (let j = i + 1; j < edges.length; j += 1) {
            const [a, b] = edges[i];
            const [c, d] = edges[j];
            const shareEndpoint =
                (a.x === c.x && a.y === c.y) ||
                (a.x === d.x && a.y === d.y) ||
                (b.x === c.x && b.y === c.y) ||
                (b.x === d.x && b.y === d.y);
            if (!shareEndpoint) {
                assert.equal(doEdgesCross(edges[i], edges[j]), false);
            }
        }
    }
});
