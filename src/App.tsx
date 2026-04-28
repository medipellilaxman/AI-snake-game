import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Terminal,
  Cpu,
  Activity,
  Zap
} from 'lucide-react';

// --- Types ---

interface Track {
  id: string;
  title: string;
  artist: string;
  url: string;
}

type Point = { x: number; y: number };

// --- Constants ---

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = 'UP';

const SYSTEM_TRACKS: Track[] = [
  {
    id: 'BOOT_01',
    title: 'BOOT_SEQUENCE',
    artist: 'ENGINE_ALPHA',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 'CORE_02',
    title: 'CORE_PULSE',
    artist: 'KERNEL_SYNTH',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 'DRIFT_03',
    title: 'NEURAL_DRIFT',
    artist: 'GHOST_IN_SHELL',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
];

// --- Components ---

const GlitchText = ({ text, className = "" }: { text: string; className?: string }) => (
  <span className={`glitch-text ${className}`} data-text={text}>
    {text}
  </span>
);

const SnakeGame = ({ onScoreUpdate }: { onScoreUpdate: (score: number) => void }) => {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [isGameOver, setIsGameOver] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood({ x: 5, y: 5 });
    setIsGameOver(false);
    setGameScore(0);
    onScoreUpdate(0);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prev => {
      const head = prev[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        setIsGameOver(true);
        return prev;
      }

      if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prev;
      }

      const newSnake = [newHead, ...prev];

      if (newHead.x === food.x && newHead.y === food.y) {
        setGameScore(s => {
          const newScore = s + 10;
          onScoreUpdate(newScore);
          return newScore;
        });
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, generateFood, isGameOver, isPaused, onScoreUpdate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    if (!isGameOver && !isPaused) {
      gameLoopRef.current = setInterval(moveSnake, 120);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isGameOver, isPaused, moveSnake]);

  return (
    <div className="relative w-full aspect-square max-w-[500px] pixel-border-cyan bg-black overflow-hidden">
      <div className="scanline" />
      
      {/* Grid */}
      <div className="absolute inset-0 grid grid-cols-20 grid-rows-20 opacity-20">
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
          <div key={i} className="border-[1px] border-cyan-500/30" />
        ))}
      </div>

      {/* Snake */}
      {snake.map((segment, i) => (
        <div
          key={`${i}-${segment.x}-${segment.y}`}
          className={`absolute w-[5%] h-[5%] ${
            i === 0 ? 'bg-white shadow-[0_0_10px_#fff]' : 'bg-cyan-500'
          }`}
          style={{
            left: `${segment.x * 5}%`,
            top: `${segment.y * 5}%`,
          }}
        />
      ))}

      {/* Food */}
      <div
        className="absolute w-[5%] h-[5%] bg-magenta-500 animate-pulse"
        style={{
          left: `${food.x * 5}%`,
          top: `${food.y * 5}%`,
        }}
      />

      {/* Overlays */}
      <AnimatePresence>
        {isGameOver && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-magenta-500/90 text-black font-pixel"
          >
            <h2 className="text-4xl font-bold mb-4">[FATAL_ERR]</h2>
            <p className="text-xl mb-8">SCORE: {gameScore}</p>
            <button 
              onClick={resetGame}
              className="px-8 py-4 bg-black text-white hover:bg-cyan-500 hover:text-black transition-all active:translate-y-1"
            >
              [RUN_REBOOT]
            </button>
          </motion.div>
        )}

        {isPaused && !isGameOver && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 font-pixel"
          >
            <button 
              onClick={() => setIsPaused(false)}
              className="group p-8 border-4 border-cyan-500 hover:bg-cyan-500 transition-all"
            >
              <Play className="w-12 h-12 text-cyan-500 group-hover:text-black fill-current" />
            </button>
            <p className="mt-8 text-cyan-500 text-xs tracking-tighter">[SYS.WAITING_FOR_INPUT]</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MusicPlayer = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const track = SYSTEM_TRACKS[currentTrackIndex];

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(() => setIsPlaying(false));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const nextTrack = () => setCurrentTrackIndex(prev => (prev + 1) % SYSTEM_TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex(prev => (prev - 1 + SYSTEM_TRACKS.length) % SYSTEM_TRACKS.length);

  return (
    <div className="w-full pixel-border-magenta bg-black p-6 font-pixel">
      <audio 
        ref={audioRef} 
        src={track.url} 
        onEnded={nextTrack}
      />
      
      <div className="flex flex-col gap-6">
        <div className="space-y-1 border-l-4 border-magenta-500 pl-4">
          <p className="text-[10px] text-magenta-500 opacity-60 font-mono tracking-widest">[AUDIO_STREAM]</p>
          <h3 className="text-xl text-white truncate break-all">{track.title}</h3>
          <p className="text-sm text-cyan-500">{track.artist}</p>
        </div>

        {/* Visualizer Mock */}
        <div className="flex items-end justify-between h-12 border-b-2 border-magenta-500/20 pb-2">
          {[...Array(16)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ height: isPlaying ? [10, 48, 20, 40, 15] : 8 }}
              transition={{ repeat: Infinity, duration: 0.4, delay: i * 0.04 }}
              className={`w-2 bg-magenta-500`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-4">
            <button onClick={prevTrack} className="hover:text-cyan-500 transition-colors">
              <SkipBack className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 border-2 border-white hover:bg-white hover:text-black transition-all"
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
            </button>
            <button onClick={nextTrack} className="hover:text-cyan-500 transition-colors">
              <SkipForward className="w-6 h-6" />
            </button>
          </div>
          
          <div className="flex items-center gap-2 text-magenta-500 animate-pulse">
            <Activity className="w-4 h-4" />
            <span className="text-[10px]">LIV_STRE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  return (
    <div className="min-h-screen bg-black text-white font-mono selection:bg-magenta-500/50">
      <div className="crt-noise" />
      <div className="scanline" />

      {/* Decorative Machine Elements */}
      <div className="fixed top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none opacity-40">
        <div className="space-y-1">
          <div className="text-[10px]">[SYS.OVR_WATCH:ACTIVE]</div>
          <div className="text-[10px]">[LOC_A: RUNNING]</div>
        </div>
        <div className="text-right space-y-1">
          <div className="text-[10px] inline-flex items-center gap-2">
            CPU_LOAD <div className="w-32 h-1 bg-white/20"><div className="w-2/3 h-full bg-cyan-500" /></div>
          </div>
          <div className="text-[10px]">{new Date().toISOString().split('T')[0]}</div>
        </div>
      </div>

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-20 flex flex-col items-center">
        {/* Title Block */}
        <header className="mb-14 text-center space-y-4">
          <div className="inline-block p-2 border-2 border-cyan-500 bg-cyan-500/10 mb-4 animate-bounce">
            <Zap className="w-4 h-4 text-cyan-500" />
          </div>
          <h1 className="text-5xl md:text-7xl font-pixel font-bold tracking-tight">
            <GlitchText text="NEON_PROTOCOL" />
            <br />
            <span className="text-magenta-500">[SNAKE.EXE]</span>
          </h1>
          <p className="text-xs tracking-[0.4em] text-cyan-500 animate-pulse">
            ESTABLISHING NEURAL LINK... [CONNECTED]
          </p>
        </header>

        {/* Console Interface */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* STATS MODULE */}
          <div className="lg:col-span-3 space-y-8 order-2 lg:order-1">
            <div className="p-6 pixel-border-cyan bg-black font-pixel">
              <div className="flex items-center gap-2 mb-4 text-cyan-500">
                <Terminal className="w-4 h-4" />
                <span className="text-[10px] tracking-widest uppercase">[DATA.H_SCORE]</span>
              </div>
              <div className="text-5xl font-black text-white">{String(highScore).padStart(4, '0')}</div>
            </div>

            <div className="p-6 pixel-border-magenta bg-black font-pixel">
              <div className="flex items-center gap-2 mb-4 text-magenta-500">
                <Cpu className="w-4 h-4" />
                <span className="text-[10px] tracking-widest uppercase">[DATA.C_SCORE]</span>
              </div>
              <div className="text-5xl font-black text-white">{String(score).padStart(4, '0')}</div>
            </div>
            
            <div className="text-[10px] space-y-4 text-white/30 tracking-widest leading-relaxed p-4 border-2 border-white/5">
              <p>// COMMAND_LIST</p>
              <p>[ARROW_KEYS]: TRANSLATE_VECTOR</p>
              <p>[SPACE_BAR]: HALT_EXECUTION</p>
              <p>[REBOOT]: CLEAR_BUFFER</p>
            </div>
          </div>

          {/* MAIN EXECUTION FIELD */}
          <div className="lg:col-span-6 flex flex-col items-center gap-10 order-1 lg:order-2">
            <SnakeGame onScoreUpdate={setScore} />
            <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent" />
          </div>

          {/* AUDIO MODULE */}
          <div className="lg:col-span-3 space-y-8 order-3">
            <MusicPlayer />
            
            <div className="space-y-4">
              <p className="text-[10px] text-magenta-500 font-pixel">[QUEUE_STACK]</p>
              {SYSTEM_TRACKS.map((t, i) => (
                <div key={t.id} className="flex flex-col p-3 border-l-2 border-white/10 hover:border-cyan-500 hover:bg-white/5 transition-all group">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[8px] opacity-30">0{i + 1}</span>
                    <span className="text-[8px] text-cyan-500 group-hover:block hidden">[READY]</span>
                  </div>
                  <p className="text-[10px] font-pixel text-white/60 group-hover:text-white truncate">{t.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Terminal */}
        <footer className="mt-24 w-full p-8 border-4 border-white/5 bg-black font-mono text-[9px] uppercase tracking-[0.5em] text-white/20">
          <div className="flex flex-col md:flex-row justify-between gap-4">
            <p className="animate-pulse">TERMINAL_REF: AI-S-0878 [v2.4.9]</p>
            <div className="flex gap-10">
              <span className="hover:text-cyan-500 cursor-crosshair">SEC_LOG</span>
              <span className="hover:text-magenta-500 cursor-crosshair">MEM_DMP</span>
              <span className="hover:text-white cursor-crosshair">SYS_X_EXIT</span>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
