import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Music, Trophy, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;

const TRACKS = [
  {
    id: 1,
    title: "Cruel Summer",
    artist: "Taylor Swift",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "neon-red"
  },
  {
    id: 2,
    title: "Midnight Drive",
    artist: "Lo-Fi Ghost",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "neon-green"
  },
  {
    id: 3,
    title: "Cyber City",
    artist: "Data Stream",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "neon-red"
  }
];

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function App() {
  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = TRACKS[currentTrackIndex];

  // --- Snake Game State ---
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // --- Music Controls ---
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = (dir: 'next' | 'prev') => {
    let nextIndex = dir === 'next' ? currentTrackIndex + 1 : currentTrackIndex - 1;
    if (nextIndex >= TRACKS.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = TRACKS.length - 1;
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      }
    }
  }, [currentTrackIndex]);

  // --- Snake Logic ---
  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood({ x: 5, y: 5 });
    setDirection('RIGHT');
    setIsGameOver(false);
    setScore(0);
    setIsPaused(true);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check collisions
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setIsGameOver(true);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, generateFood, isGameOver, isPaused, score, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': 
          if (isGameOver) resetGame();
          else setIsPaused(p => !p);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGameOver]);

  useEffect(() => {
    const speed = Math.max(50, INITIAL_SPEED - (score / 10) * SPEED_INCREMENT);
    gameLoopRef.current = setInterval(moveSnake, speed);
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [moveSnake, score]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-black to-black screen-tear">
      <audio ref={audioRef} onEnded={() => skipTrack('next')} />

      {/* Header */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="text-center mb-8"
      >
        <h1 
          className="text-5xl md:text-7xl font-black tracking-tighter neon-text-red mb-2 italic uppercase font-digital glitch-text cursor-default transition-all duration-300"
          data-text="Neon Snake"
        >
          Neon Snake
        </h1>
        <p className="text-zinc-500 font-mono text-xs tracking-widest uppercase">
          Play the beat • Master the grid
        </p>
      </motion.div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Sidebar Left: Stats */}
        <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="p-6 bg-zinc-900/50 backdrop-blur-xl neon-border-green rounded-2xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <Trophy className="w-5 h-5 neon-text-green" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Scoreboard</h2>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-zinc-500 uppercase mb-1">Current Score</p>
                <p 
                  className="text-5xl font-black neon-text-green font-digital glitch-text transition-all duration-300 cursor-default"
                  data-text={score}
                >
                  {score}
                </p>
              </div>
              <div className="h-px bg-zinc-800" />
              <div>
                <p className="text-xs text-zinc-500 uppercase mb-1">High Score</p>
                <p 
                  className="text-3xl font-black text-white font-digital glitch-text transition-all duration-300 cursor-default"
                  data-text={highScore}
                >
                  {highScore}
                </p>
              </div>
            </div>
          </motion.div>

          <div className="p-6 bg-zinc-900/30 rounded-2xl border border-zinc-800 text-xs text-zinc-500 leading-relaxed">
            <p className="mb-2 font-bold text-zinc-400 uppercase tracking-tighter">Controls</p>
            <ul className="space-y-1">
              <li>Arrows: Move Snake</li>
              <li>Space: Pause / Restart</li>
            </ul>
          </div>
        </div>

        {/* Center: Game Board */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="relative aspect-square w-full max-w-[500px] mx-auto bg-zinc-950 neon-border-red rounded-lg overflow-hidden group">
            {/* Grid Background */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" 
                 style={{ 
                   backgroundImage: 'linear-gradient(#ff3131 1px, transparent 1px), linear-gradient(90deg, #ff3131 1px, transparent 1px)',
                   backgroundSize: `${100/GRID_SIZE}% ${100/GRID_SIZE}%`
                 }} 
            />

            {/* Snake & Food */}
            <div className="relative w-full h-full">
              {/* Food */}
              <motion.div 
                animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 180] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="absolute bg-neon-red rounded-sm shadow-[0_0_10px_#ff3131]"
                style={{
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                  width: `${100 / GRID_SIZE}%`,
                  height: `${100 / GRID_SIZE}%`
                }}
              />
              
              {/* Snake */}
              {snake.map((segment, i) => (
                <div 
                  key={i}
                  className={`absolute rounded-sm transition-all duration-100 ${i === 0 ? 'bg-white z-10 shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'bg-neon-green shadow-[0_0_8px_#39ff14]'}`}
                  style={{
                    left: `${(segment.x / GRID_SIZE) * 100}%`,
                    top: `${(segment.y / GRID_SIZE) * 100}%`,
                    width: `${100 / GRID_SIZE}%`,
                    height: `${100 / GRID_SIZE}%`,
                    opacity: 1 - (i / snake.length) * 0.6
                  }}
                />
              ))}
            </div>

            {/* Overlays */}
            <AnimatePresence>
              {(isGameOver || isPaused) && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-20"
                >
                  {isGameOver ? (
                    <>
                      <h2 
                        className="text-4xl font-black neon-text-red mb-2 uppercase italic glitch-text"
                        data-text="Game Over"
                      >
                        Game Over
                      </h2>
                      <p className="text-zinc-400 mb-6">Final Score: {score}</p>
                      <button 
                        onClick={resetGame}
                        className="flex items-center gap-2 px-6 py-3 bg-neon-red text-black font-bold rounded-full hover:scale-105 transition-transform"
                      >
                        <RefreshCw className="w-5 h-5" />
                        Try Again
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 
                        className="text-4xl font-black neon-text-green mb-6 uppercase italic glitch-text"
                        data-text="Paused"
                      >
                        Paused
                      </h2>
                      <button 
                        onClick={() => setIsPaused(false)}
                        className="flex items-center gap-2 px-8 py-4 bg-neon-green text-black font-bold rounded-full hover:scale-105 transition-transform"
                      >
                        <Play className="w-6 h-6 fill-current" />
                        Resume Game
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Sidebar Right: Music Player */}
        <div className="lg:col-span-3 space-y-4 order-3">
          <motion.div 
            whileHover={{ scale: 1.02 }}
            className="p-6 bg-zinc-900/50 backdrop-blur-xl neon-border-green rounded-2xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <Music className="w-5 h-5 neon-text-green" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">Now Playing</h2>
            </div>

            <div className="aspect-square w-full bg-zinc-950 rounded-xl mb-6 flex items-center justify-center relative overflow-hidden group">
              <motion.div 
                animate={isPlaying ? { rotate: 360 } : {}}
                transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
                className="w-32 h-32 rounded-full border-4 border-dashed border-neon-green/30 flex items-center justify-center"
              >
                <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center">
                  <div className="w-4 h-4 rounded-full bg-neon-green shadow-[0_0_10px_#39ff14]" />
                </div>
              </motion.div>
              
              {/* Visualizer bars */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-1 h-8">
                {[...Array(5)].map((_, i) => (
                  <motion.div 
                    key={i}
                    animate={isPlaying ? { height: [4, 24, 8, 20, 4] } : { height: 4 }}
                    transition={{ repeat: Infinity, duration: 0.5 + i * 0.1 }}
                    className="w-1 bg-neon-green rounded-full"
                  />
                ))}
              </div>
            </div>

            <div className="text-center mb-6">
              <h3 className="font-bold text-lg truncate">{currentTrack.title}</h3>
              <p className="text-zinc-500 text-sm">{currentTrack.artist}</p>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button 
                onClick={() => skipTrack('prev')}
                className="text-zinc-400 hover:text-white transition-colors"
              >
                <SkipBack className="w-6 h-6" />
              </button>
            <button 
                onClick={togglePlay}
                className="w-12 h-12 flex items-center justify-center bg-white text-black rounded-full hover:scale-110 transition-transform"
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
              <button 
                onClick={() => skipTrack('next')}
                className="text-zinc-400 hover:text-white transition-colors"
              >
                <SkipForward className="w-6 h-6" />
              </button>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-zinc-500" />
              <div className="flex-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
                <motion.div 
                  animate={isPlaying ? { width: ['0%', '100%'] } : {}}
                  transition={{ duration: 180, repeat: Infinity }}
                  className="h-full bg-neon-green"
                />
              </div>
            </div>
          </motion.div>

          <div className="space-y-2">
            {TRACKS.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setIsPlaying(true);
                }}
                className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${
                  currentTrackIndex === idx 
                    ? 'bg-zinc-800 text-white border border-zinc-700' 
                    : 'text-zinc-500 hover:bg-zinc-900'
                }`}
              >
                <div className={`w-2 h-2 rounded-full ${currentTrackIndex === idx ? 'bg-neon-green shadow-[0_0_5px_#39ff14]' : 'bg-zinc-700'}`} />
                <span className="text-xs font-bold uppercase tracking-tight truncate">{track.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 text-zinc-600 text-[10px] uppercase tracking-[0.3em] font-mono">
        System Protocol v2.0.26 • Connected to Neural Network
      </div>
    </div>
  );
}
