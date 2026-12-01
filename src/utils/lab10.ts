import type { Point } from "../types/types";

// Лежит ли точка d внутри описанной окружности треугольника abc
const inCircumcircle = (a: Point, b: Point, c: Point, d: Point): boolean => {
    const x1 = a.x;
    const y1 = a.y;
    const x2 = b.x;
    const y2 = b.y;
    const x3 = c.x;
    const y3 = c.y;
    const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
    if (Math.abs(D) < 1e-10) return false; // Точки a, b и c коллинеарны
    // Находим координаты центра описанной окружности (x0, y0)
    const x0 =
        ((x1 * x1 + y1 * y1) * (y2 - y3) +
            (x2 * x2 + y2 * y2) * (y3 - y1) +
            (x3 * x3 + y3 * y3) * (y1 - y2)) /
        D;
    const y0 =
        ((x1 * x1 + y1 * y1) * (x3 - x2) +
            (x2 * x2 + y2 * y2) * (x1 - x3) +
            (x3 * x3 + y3 * y3) * (x2 - x1)) /
        D;
    const R2 = (x1 - x0) ** 2 + (y1 - y0) ** 2; // Радиус описанной окружности в квадрате
    const det = (d.x - x0) ** 2 + (d.y - y0) ** 2 - R2; // Положение точки d относительно окружности
    return det < 0; // Если det < 0, то точка d внутри окружности, если det > 0, то снаружи
};

/** Строит триангуляцию Делоне методом Бойера-Ватсона. */
export function buildDelaunayTriangulation(points: Point[]): Point[][] {
    const n = points.length;
    if (n < 3) return [];

    const triangles: Point[][] = [];

    for (let i = 0; i < n - 2; i++) {
        for (let j = i + 1; j < n - 1; j++) {
            for (let k = j + 1; k < n; k++) {
                const a = points[i],
                    b = points[j],
                    c = points[k];

                // Пропускаем коллинеарные (вырожденные) треугольники
                const orient =
                    (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
                if (Math.abs(orient) < 1e-10) continue;

                // Условие Делоне: ни одна другая точка не внутри описанной окружности
                let valid = true;
                for (let m = 0; m < n; m++) {
                    if (m === i || m === j || m === k) continue;
                    if (inCircumcircle(a, b, c, points[m])) {
                        valid = false;
                        break;
                    }
                }
                if (valid) triangles.push([a, b, c]);
            }
        }
    }

    return triangles;
}
