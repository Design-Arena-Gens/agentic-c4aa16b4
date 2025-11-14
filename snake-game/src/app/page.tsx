"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./page.module.css";

type Direction = "up" | "down" | "left" | "right";

type Point = {
  x: number;
  y: number;
};

const BOARD_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 8, y: 10 },
  { x: 7, y: 10 },
  { x: 6, y: 10 },
];
const INITIAL_DIRECTION: Direction = "right";
const BASE_SPEED = 140;

const randomPoint = (occupied: Set<string>) => {
  let x = Math.floor(Math.random() * BOARD_SIZE);
  let y = Math.floor(Math.random() * BOARD_SIZE);

  while (occupied.has(`${x}-${y}`)) {
    x = Math.floor(Math.random() * BOARD_SIZE);
    y = Math.floor(Math.random() * BOARD_SIZE);
  }

  return { x, y };
};

const getNextHead = (head: Point, direction: Direction): Point => {
  switch (direction) {
    case "up":
      return { x: head.x, y: head.y - 1 };
    case "down":
      return { x: head.x, y: head.y + 1 };
    case "left":
      return { x: head.x - 1, y: head.y };
    case "right":
    default:
      return { x: head.x + 1, y: head.y };
  }
};

export default function Home() {
  const [snake, setSnake] = useState<Point[]>(() =>
    INITIAL_SNAKE.map((segment) => ({ ...segment })),
  );
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>(() =>
    randomPoint(new Set(INITIAL_SNAKE.map((segment) => `${segment.x}-${segment.y}`))),
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    if (typeof window === "undefined") {
      return 0;
    }

    try {
      const stored = window.localStorage.getItem("snake_high_score");
      return stored ? Number.parseInt(stored, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [speed, setSpeed] = useState(BASE_SPEED);

  const directionRef = useRef(direction);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    try {
      localStorage.setItem("snake_high_score", highScore.toString());
    } catch {
      // ignore errors from unavailable storage
    }
  }, [highScore]);

  const snakeKeys = useMemo(() => new Set(snake.map((segment) => `${segment.x}-${segment.y}`)), [snake]);
  const headKey = `${snake[0].x}-${snake[0].y}`;
  const foodKey = `${food.x}-${food.y}`;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const currentDirection = directionRef.current;
      const nextDirection: Record<string, Direction> = {
        arrowup: "up",
        w: "up",
        arrowdown: "down",
        s: "down",
        arrowleft: "left",
        a: "left",
        arrowright: "right",
        d: "right",
      };

      if (!(key in nextDirection)) {
        if (key === " ") {
          event.preventDefault();
          setIsPlaying((prev) => !prev);
        }
        return;
      }

      const proposed = nextDirection[key];

      if (
        (currentDirection === "up" && proposed === "down") ||
        (currentDirection === "down" && proposed === "up") ||
        (currentDirection === "left" && proposed === "right") ||
        (currentDirection === "right" && proposed === "left")
      ) {
        return;
      }

      setDirection(proposed);
      setIsPlaying(true);
    },
    [setDirection],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setSnake((prevSnake) => {
        const currentDirection = directionRef.current;
        const nextHead = getNextHead(prevSnake[0], currentDirection);
        const nextHeadKey = `${nextHead.x}-${nextHead.y}`;
        const occupied = new Set(prevSnake.map((segment) => `${segment.x}-${segment.y}`));

        const hitsWall =
          nextHead.x < 0 ||
          nextHead.y < 0 ||
          nextHead.x >= BOARD_SIZE ||
          nextHead.y >= BOARD_SIZE;
        const hitsSelf = occupied.has(nextHeadKey);

        if (hitsWall || hitsSelf) {
          setIsGameOver(true);
          setIsPlaying(false);
          const finalScore = prevSnake.length - INITIAL_SNAKE.length;
          setScore(finalScore);
          setHighScore((prevHigh) => (finalScore > prevHigh ? finalScore : prevHigh));
          return prevSnake;
        }

        const newSnake = [nextHead, ...prevSnake];
        const hasEaten = nextHeadKey === `${food.x}-${food.y}`;

        if (!hasEaten) {
          newSnake.pop();
        } else {
          const occupiedAfterEat = new Set(newSnake.map((segment) => `${segment.x}-${segment.y}`));
          const nextFood = randomPoint(occupiedAfterEat);
          setFood(nextFood);
          const currentScore = newSnake.length - INITIAL_SNAKE.length;
          setScore(currentScore);
          setHighScore((prevHigh) => (currentScore > prevHigh ? currentScore : prevHigh));
          setSpeed((prevSpeed) => Math.max(60, prevSpeed - 4));
        }

        return newSnake;
      });
    }, speed);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [food, isPlaying, speed]);

  const startGame = useCallback(() => {
    setSnake(INITIAL_SNAKE.map((segment) => ({ ...segment })));
    setDirection(INITIAL_DIRECTION);
    setFood(
      randomPoint(new Set(INITIAL_SNAKE.map((segment) => `${segment.x}-${segment.y}`))),
    );
    setScore(0);
    setSpeed(BASE_SPEED);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <h1 className={styles.title}>Snake</h1>
        <p className={styles.subtitle}>Use arrow keys or WASD. Press space to pause or resume.</p>
      </header>

      <main className={styles.playArea}>
        <div className={styles.board}>
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, index) => {
            const x = index % BOARD_SIZE;
            const y = Math.floor(index / BOARD_SIZE);
            const key = `${x}-${y}`;
            const isSnake = snakeKeys.has(key);
            const isHead = key === headKey;
            const isFood = key === foodKey;

            return (
              <div
                key={key}
                className={[
                  styles.cell,
                  isSnake && styles.snake,
                  isHead && styles.head,
                  isFood && styles.food,
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            );
          })}
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.scoreCard}>
            <div>
              <span className={styles.scoreLabel}>Score</span>
              <span className={styles.scoreValue}>{score}</span>
            </div>
            <div>
              <span className={styles.scoreLabel}>High Score</span>
              <span className={styles.scoreValue}>{highScore}</span>
            </div>
          </div>

          <div className={styles.controls}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={startGame}
            >
              {isGameOver ? "Play Again" : "Restart"}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setIsPlaying((prev) => !prev)}
            >
              {isPlaying ? "Pause" : "Resume"}
            </button>
          </div>

          <section className={styles.instructions}>
            <h2>Instructions</h2>
            <ul>
              <li>Collect food to grow longer and earn points.</li>
              <li>Avoid running into walls or your own tail.</li>
              <li>Speed increases slightly each time you eat.</li>
            </ul>
          </section>

          {isGameOver && <div className={styles.gameOver}>Game Over</div>}
        </aside>
      </main>
    </div>
  );
}
