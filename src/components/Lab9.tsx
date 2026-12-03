import { useEffect, useMemo, useRef, useState } from "react";
import Graph from "./Graph";
import {
    advanceBalls,
    createBalls,
    type Ball,
    type BallBounds,
} from "../utils/lab9";

const BOUNDS: BallBounds = {
    left: -8,
    right: 8,
    bottom: -6,
    top: 6,
};
const RADIUS = 0.4;
const INITIAL_COUNT = 8;
const COLORS = [
    Desmos.Colors.RED,
    Desmos.Colors.BLUE,
    Desmos.Colors.ORANGE,
    Desmos.Colors.PURPLE,
    Desmos.Colors.GREEN,
];

const Lab9 = () => {
    const [ballCount, setBallCount] = useState(INITIAL_COUNT);
    const [balls, setBalls] = useState<Ball[]>(() =>
        createBalls(INITIAL_COUNT, RADIUS, BOUNDS),
    );
    const [isRunning, setIsRunning] = useState(true);
    const [collisionCount, setCollisionCount] = useState(0);
    const ballsRef = useRef(balls);
    const isRunningRef = useRef(isRunning);
    const graphPanelRef = useRef<HTMLElement | null>(null);
    const [graphAspect, setGraphAspect] = useState(18 / 14);

    useEffect(() => {
        const panel = graphPanelRef.current;
        if (!panel) return;

        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            if (width <= 0 || height <= 0) return;

            const aspect = width / height;
            setGraphAspect((current) =>
                Math.abs(current - aspect) < 0.001 ? current : aspect,
            );
        });

        observer.observe(panel);
        return () => observer.disconnect();
    }, []);

    const mathBounds = useMemo(() => {
        let halfWidth = (BOUNDS.right - BOUNDS.left) / 2 + 1;
        let halfHeight = (BOUNDS.top - BOUNDS.bottom) / 2 + 1;
        const boundsAspect = halfWidth / halfHeight;

        // Равный масштаб осей сохраняет круги круглыми при любом размере окна.
        if (graphAspect > boundsAspect) {
            halfWidth = halfHeight * graphAspect;
        } else {
            halfHeight = halfWidth / graphAspect;
        }

        return {
            left: -halfWidth,
            right: halfWidth,
            bottom: -halfHeight,
            top: halfHeight,
        };
    }, [graphAspect]);

    useEffect(() => {
        ballsRef.current = balls;
    }, [balls]);

    useEffect(() => {
        isRunningRef.current = isRunning;
    }, [isRunning]);

    useEffect(() => {
        let animationFrame = 0;
        let previousTime = 0;
        let lastUpdate = 0;

        const animate = (time: number) => {
            animationFrame = requestAnimationFrame(animate);
            if (!isRunningRef.current || time - lastUpdate < 40) return;

            const deltaTime = previousTime
                ? Math.min((time - previousTime) / 1000, 0.05)
                : 0.04;
            previousTime = time;
            lastUpdate = time;

            const result = advanceBalls(
                ballsRef.current,
                deltaTime,
                RADIUS,
                BOUNDS,
            );
            ballsRef.current = result.balls;
            setBalls(result.balls);
            if (result.collision) {
                setCollisionCount((count) => count + 1);
            }
        };

        animationFrame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationFrame);
    }, []);

    const expressions = useMemo<Desmos.ExpressionState[]>(() => {
        const { left, right, bottom, top } = BOUNDS;
        const edges: Desmos.ExpressionState[] = [
            {
                id: "lab9-side-ab",
                latex: `(${left},${bottom}+t*${top - bottom})\\{0\\le t\\le1\\}`,
                color: Desmos.Colors.BLACK,
                lineWidth: 3,
            },
            {
                id: "lab9-side-bc",
                latex: `(${left}+t*${right - left},${top})\\{0\\le t\\le1\\}`,
                color: Desmos.Colors.BLACK,
                lineWidth: 3,
            },
            {
                id: "lab9-side-cd",
                latex: `(${right},${top}-t*${top - bottom})\\{0\\le t\\le1\\}`,
                color: Desmos.Colors.BLACK,
                lineWidth: 3,
            },
            {
                id: "lab9-side-da",
                latex: `(${right}-t*${right - left},${bottom})\\{0\\le t\\le1\\}`,
                color: Desmos.Colors.BLACK,
                lineWidth: 3,
            },
        ];
        const circles: Desmos.ExpressionState[] = balls.map((ball) => ({
            id: `lab9-ball-${ball.id}`,
            latex: `(x-${ball.x})^2+(y-${ball.y})^2\\le${RADIUS ** 2}`,
            color: COLORS[ball.id % COLORS.length],
            fillOpacity: 0.8,
            lineWidth: 1,
        }));

        return [...edges, ...circles];
    }, [balls]);

    const reset = (count = ballCount) => {
        const nextBalls = createBalls(count, RADIUS, BOUNDS);
        ballsRef.current = nextBalls;
        setBalls(nextBalls);
        setCollisionCount(0);
    };

    return (
        <main className="lab-page lab9-page">
            <section className="control-panel">
                <p className="eyebrow">Лабораторная работа 9</p>
                <h1>Движение шаров</h1>
                <p className="description">
                    Шары отражаются от сторон прямоугольника. На каждом кадре
                    методом «разделяй и властвуй» находится ближайшая пара.
                </p>

                <div className="result-box" aria-live="polite">
                    <span>Столкновений</span>
                    <strong>{collisionCount}</strong>
                    <small>
                        Шаров: {balls.length} · радиус R = {RADIUS}
                    </small>
                </div>

                <div className="control-group">
                    <label htmlFor="lab9-ball-count">
                        Количество шаров: {ballCount}
                    </label>
                    <input
                        id="lab9-ball-count"
                        type="range"
                        min="2"
                        max="20"
                        value={ballCount}
                        onChange={(event) => {
                            const count = Number(event.target.value);
                            setBallCount(count);
                            reset(count);
                        }}
                    />
                </div>

                <div className="button-group">
                    <button
                        type="button"
                        className="new-case-button"
                        onClick={() => setIsRunning((running) => !running)}
                    >
                        {isRunning ? "Пауза" : "Продолжить"}
                    </button>
                    <button
                        type="button"
                        className="new-case-button"
                        onClick={() => reset()}
                    >
                        Новый набор
                    </button>
                </div>

                <div className="coordinates">
                    <div>
                        <span>Прямоугольник</span>
                        <b>
                            [{BOUNDS.left}; {BOUNDS.right}] × [{BOUNDS.bottom};{" "}
                            {BOUNDS.top}]
                        </b>
                    </div>
                    <div>
                        <span>Поиск пары</span>
                        <b>O(n log n)</b>
                    </div>
                </div>
            </section>

            <section
                ref={graphPanelRef}
                className="graph-panel"
                aria-label="Анимация движения шаров"
            >
                <Graph expressions={expressions} mathBounds={mathBounds} />
            </section>
        </main>
    );
};

export default Lab9;
