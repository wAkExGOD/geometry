import { useMemo, useState } from "react";
import Graph from "./Graph";
import type { Point } from "../types/types";
import { buildDelaunayTriangulation } from "../utils/lab10";

function createPoints(count: number): Point[] {
    const points: Point[] = [];
    while (points.length < count) {
        const point = {
            x: Math.round((Math.random() * 16 - 8) * 10) / 10,
            y: Math.round((Math.random() * 16 - 8) * 10) / 10,
        };
        const duplicate = points.some(
            (savedPoint) =>
                savedPoint.x === point.x && savedPoint.y === point.y,
        );
        if (!duplicate) points.push(point);
    }
    return points;
}

function formatEdge(first: Point, second: Point): string {
    const x = `(1-t)*(${first.x})+t*(${second.x})`;
    const y = `(1-t)*(${first.y})+t*(${second.y})`;
    return `(${x},${y})\\{0\\le t\\le 1\\}`;
}

const Lab10 = () => {
    const [pointCount, setPointCount] = useState(10);
    const [points, setPoints] = useState<Point[]>(() => createPoints(10));
    const triangles = useMemo(
        () => buildDelaunayTriangulation(points),
        [points],
    );

    const expressions = useMemo<Desmos.ExpressionState[]>(() => {
        const edgeKeys = new Set<string>();
        const edgeExpressions: Desmos.ExpressionState[] = [];

        for (const triangle of triangles) {
            const edges: Array<[Point, Point]> = [
                [triangle[0], triangle[1]],
                [triangle[1], triangle[2]],
                [triangle[2], triangle[0]],
            ];
            for (const [first, second] of edges) {
                const firstKey = `${first.x},${first.y}`;
                const secondKey = `${second.x},${second.y}`;
                const edgeKey =
                    firstKey < secondKey
                        ? `${firstKey}|${secondKey}`
                        : `${secondKey}|${firstKey}`;
                if (edgeKeys.has(edgeKey)) continue;

                edgeKeys.add(edgeKey);
                edgeExpressions.push({
                    id: `delaunay-edge-${edgeExpressions.length}`,
                    latex: formatEdge(first, second),
                    color: Desmos.Colors.BLUE,
                    lineWidth: 2,
                });
            }
        }

        return [
            ...edgeExpressions,
            ...points.map((point, index) => ({
                id: `delaunay-point-${index}`,
                latex: `(${point.x},${point.y})`,
                color: Desmos.Colors.RED,
                pointSize: 10,
                label: `p${index + 1}`,
                showLabel: true,
            })),
        ];
    }, [points, triangles]);

    const reset = (count = pointCount) => {
        setPoints(createPoints(count));
    };

    return (
        <main className="lab-page lab10-page">
            <section className="control-panel">
                <p className="eyebrow">Лабораторная работа 10</p>
                <h1>Триангуляция Делоне</h1>
                <p className="description">
                    Для заданного множества точек строится триангуляция
                    методом Бойера-Ватсона.
                </p>

                <div className="result-box">
                    <span>Треугольников</span>
                    <strong>{triangles.length}</strong>
                    <small>Точек множества: {points.length}</small>
                </div>

                <div className="control-group">
                    <label htmlFor="lab10-point-count">
                        Количество точек: {pointCount}
                    </label>
                    <input
                        id="lab10-point-count"
                        type="range"
                        min="3"
                        max="30"
                        value={pointCount}
                        onChange={(event) => {
                            const value = Number(event.target.value);
                            setPointCount(value);
                            reset(value);
                        }}
                    />
                </div>

                <button
                    type="button"
                    className="new-case-button"
                    onClick={() => reset()}
                >
                    Новый набор точек
                </button>

                <div className="coordinates">
                    {points.map((point, index) => (
                        <div key={`lab10-coordinate-${index}`}>
                            <span>p{index + 1}</span>
                            <b>({point.x}, {point.y})</b>
                        </div>
                    ))}
                </div>
            </section>

            <section
                className="graph-panel"
                aria-label="Триангуляция множества точек Делоне"
            >
                <Graph expressions={expressions} scale={12} />
            </section>
        </main>
    );
};

export default Lab10;
