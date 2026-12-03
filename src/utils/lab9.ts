import type { Point } from '../types/types';
import { reflectVelocity } from './geometry.ts';

export type Ball = Point & {
   id: number;
   vx: number;
   vy: number;
};

export type BallBounds = {
   left: number;
   right: number;
   bottom: number;
   top: number;
};

export type ClosestPair = {
   firstIndex: number;
   secondIndex: number;
   distance: number;
};

type IndexedPoint = Point & { index: number };
type PairCandidate = {
   firstIndex: number;
   secondIndex: number;
   distanceSquared: number;
};

function squaredDistance(first: Point, second: Point): number {
   return (first.x - second.x) ** 2 + (first.y - second.y) ** 2;
}

function reflectBallVelocity(ball: Ball, edgeStart: Point, edgeEnd: Point): void {
   const reflected = reflectVelocity({ x: ball.vx, y: ball.vy }, edgeStart, edgeEnd);
   ball.vx = reflected.x;
   ball.vy = reflected.y;
}

function closerPair(
   first: PairCandidate | null,
   second: PairCandidate | null
): PairCandidate | null {
   if (!first) return second;
   if (!second) return first;
   return first.distanceSquared <= second.distanceSquared ? first : second;
}

/** Находит ближайшую пару за O(n log n), делением множества точек пополам. */
export function findClosestPair(points: Point[]): ClosestPair | null {
   if (points.length < 2) return null;

   // Сортировки выполняются один раз; дальше в рекурсии сохраняем порядок по y.
   const sortedByX: IndexedPoint[] = points
      .map((point, index) => ({ ...point, index }))
      .sort((first, second) => first.x - second.x || first.y - second.y);
   const sortedByY = [...sortedByX].sort(
      (first, second) => first.y - second.y || first.x - second.x
   );

   function search(byX: IndexedPoint[], byY: IndexedPoint[]): PairCandidate {
      // Для маленьких подмножеств быстрее проверить все пары напрямую.
      if (byX.length <= 3) {
         let best: PairCandidate | null = null;
         for (let first = 0; first < byX.length; first += 1) {
            for (let second = first + 1; second < byX.length; second += 1) {
               best = closerPair(best, {
                  firstIndex: byX[first].index,
                  secondIndex: byX[second].index,
                  distanceSquared: squaredDistance(byX[first], byX[second])
               });
            }
         }
         return best!;
      }

      const middle = Math.floor(byX.length / 2);
      const leftByX = byX.slice(0, middle);
      const rightByX = byX.slice(middle);
      // Индексы сохраняют корректное разбиение даже при одинаковых x.
      const leftIndices = new Set(leftByX.map(point => point.index));
      const leftByY: IndexedPoint[] = [];
      const rightByY: IndexedPoint[] = [];

      for (const point of byY) {
         (leftIndices.has(point.index) ? leftByY : rightByY).push(point);
      }

      let best = closerPair(search(leftByX, leftByY), search(rightByX, rightByY))!;
      // Между половинами могут быть ближайшими только точки в полосе 2d.
      /*
      берётся вертикальная линия-разрез между половинами. Из всех точек выбираются только те,
      что находятся от разреза ближе, чем текущее лучшее расстояние */
      const middleX = (leftByX[leftByX.length - 1].x + rightByX[0].x) / 2;
      const strip = byY.filter(point => (point.x - middleX) ** 2 < best.distanceSquared);

      for (let first = 0; first < strip.length; first += 1) {
         // Геометрическое свойство ближайшей пары ограничивает проверку 7 точками.
         for (
            let second = first + 1;
            second < strip.length && second <= first + 7;
            second += 1
         ) {
            const distance = squaredDistance(strip[first], strip[second]);
            if (distance < best.distanceSquared) {
               best = {
                  firstIndex: strip[first].index,
                  secondIndex: strip[second].index,
                  distanceSquared: distance
               };
            }
         }
      }

      return best;
   }

   const closest = search(sortedByX, sortedByY);
   return {
      firstIndex: closest.firstIndex,
      secondIndex: closest.secondIndex,
      distance: Math.sqrt(closest.distanceSquared)
   };
}

/** Продвигает шары на один кадр, учитывая стенки и ближайшую пару. */
export function advanceBalls(
   balls: Ball[],
   deltaTime: number,
   radius: number,
   bounds: BallBounds
): { balls: Ball[]; collision: boolean; closestPair: ClosestPair | null } {
   const nextBalls = balls.map(ball => ({ ...ball }));
   // Проверяем только ближайшую пару, как требуется в условии задания.
   const closestPair = findClosestPair(nextBalls);
   let collision = false;

   if (closestPair && closestPair.distance < radius * 2) {
      const first = nextBalls[closestPair.firstIndex];
      const second = nextBalls[closestPair.secondIndex];
      const differenceX = second.x - first.x;
      const differenceY = second.y - first.y;
      const distance = closestPair.distance;
      const normalX = distance > 0 ? differenceX / distance : 1;
      const normalY = distance > 0 ? differenceY / distance : 0;
      const closingSpeed =
         (second.vx - first.vx) * normalX + (second.vy - first.vy) * normalY;

      if (closingSpeed < 0) {
         // При сближении меняем направления скоростей на противоположные.
         first.vx *= -1;
         first.vy *= -1;
         second.vx *= -1;
         second.vy *= -1;
         collision = true;
      }

      // Разводим центры, чтобы шары не оставались в состоянии столкновения.
      const overlap = Math.max(0, radius * 2 - distance) / 2 + 1e-6;
      first.x -= normalX * overlap;
      first.y -= normalY * overlap;
      second.x += normalX * overlap;
      second.y += normalY * overlap;
   }

   const maxX = bounds.right - radius;
   const minX = bounds.left + radius;
   const maxY = bounds.top - radius;
   const minY = bounds.bottom + radius;

   for (const ball of nextBalls) {
      ball.x += ball.vx * deltaTime;
      ball.y += ball.vy * deltaTime;

      if (ball.x < minX) {
         ball.x = minX;
         if (ball.vx < 0) {
            reflectBallVelocity(
               ball,
               { x: bounds.left, y: bounds.bottom },
               { x: bounds.left, y: bounds.top }
            );
         }
      } else if (ball.x > maxX) {
         ball.x = maxX;
         if (ball.vx > 0) {
            reflectBallVelocity(
               ball,
               { x: bounds.right, y: bounds.bottom },
               { x: bounds.right, y: bounds.top }
            );
         }
      }

      if (ball.y < minY) {
         ball.y = minY;
         if (ball.vy < 0) {
            reflectBallVelocity(
               ball,
               { x: bounds.left, y: bounds.bottom },
               { x: bounds.right, y: bounds.bottom }
            );
         }
      } else if (ball.y > maxY) {
         ball.y = maxY;
         if (ball.vy > 0) {
            reflectBallVelocity(
               ball,
               { x: bounds.left, y: bounds.top },
               { x: bounds.right, y: bounds.top }
            );
         }
      }
   }

   return { balls: nextBalls, collision, closestPair };
}

/** Создаёт шары с непересекающимися начальными позициями и случайными скоростями. */
export function createBalls(count: number, radius: number, bounds: BallBounds): Ball[] {
   const balls: Ball[] = [];
   const minimumDistance = radius * 2.15;
   let attempts = 0;

   while (balls.length < count && attempts < count * 500) {
      attempts += 1;
      const x =
         bounds.left + radius + Math.random() * (bounds.right - bounds.left - radius * 2);
      const y =
         bounds.bottom +
         radius +
         Math.random() * (bounds.top - bounds.bottom - radius * 2);
      if (balls.some(ball => squaredDistance(ball, { x, y }) < minimumDistance ** 2)) {
         continue;
      }

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 1.3;
      balls.push({
         id: balls.length,
         x,
         y,
         vx: Math.cos(angle) * speed,
         vy: Math.sin(angle) * speed
      });
   }

   return balls;
}
