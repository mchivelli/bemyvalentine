import { motion } from 'framer-motion';
import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import FloatingHearts from './FloatingHearts';

function launchConfetti() {
  const duration = 4000;
  const end = Date.now() + duration;
  const colors = ['#ff3366', '#ff6b9d', '#c44dff', '#ffb3cc', '#ff69b4', '#ffd700', '#ff1493'];

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 3,
      angle: 90,
      spread: 120,
      origin: { x: 0.5, y: 0.3 },
      colors,
      shapes: ['circle'],
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();

  // Big burst
  setTimeout(() => {
    confetti({
      particleCount: 150,
      spread: 180,
      origin: { x: 0.5, y: 0.5 },
      colors,
      startVelocity: 45,
    });
  }, 500);
}

export default function YesScreen() {
  useEffect(() => {
    launchConfetti();
  }, []);

  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center"
      style={{
        zIndex: 100,
        background: 'linear-gradient(135deg, #1a0011 0%, #2d0a1e 30%, #1a0025 60%, #0d0015 100%)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <FloatingHearts burst />

      <motion.div
        className="text-[120px] leading-none"
        style={{ animation: 'heartPulse 0.8s ease-in-out infinite' }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.1 }}
      >
        💖
      </motion.div>

      <motion.h1
        className="text-5xl md:text-7xl font-bold mt-6 mb-4"
        style={{
          fontFamily: "'Dancing Script', cursive",
          color: '#ff6b9d',
          textShadow: '0 0 40px rgba(255, 100, 150, 0.5)',
        }}
        initial={{ opacity: 0, scale: 0.3, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.3 }}
      >
        JAAAAA!! 🎉
      </motion.h1>

      <motion.p
        className="text-lg md:text-xl"
        style={{ color: 'rgba(255, 180, 200, 0.8)' }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        Ich wusste, du sagst Ja! 😏💕
      </motion.p>

      {/* Floating emojis celebration */}
      {
        Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="fixed text-3xl pointer-events-none"
            style={{ zIndex: 101 }}
            initial={{
              x: window.innerWidth / 2,
              y: window.innerHeight / 2,
              opacity: 1,
              scale: 0,
            }}
            animate={{
              x: window.innerWidth / 2 + (Math.random() - 0.5) * window.innerWidth,
              y: (Math.random() - 0.5) * window.innerHeight,
              opacity: 0,
              scale: Math.random() * 1.5 + 0.5,
              rotate: Math.random() * 720 - 360,
            }}
            transition={{
              duration: Math.random() * 2 + 1.5,
              delay: Math.random() * 0.8,
              ease: 'easeOut',
            }}
          >
            {['❤️', '💕', '💖', '✨', '🎉', '💗', '🩷', '🌸', '💘', '🥰'][i % 10]}
          </motion.div>
        ))
      }
    </motion.div >
  );
}
