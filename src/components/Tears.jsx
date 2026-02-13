import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';

export function useTears() {
  const [tears, setTears] = useState([]);

  const spawnTears = () => {
    const newTears = Array.from({ length: 4 }, (_, i) => ({
      id: Date.now() + i,
      offsetX: (Math.random() - 0.5) * 40,
      delay: i * 0.25,
    }));
    setTears(prev => [...prev, ...newTears]);
    setTimeout(() => {
      setTears(prev => prev.filter(t => !newTears.find(n => n.id === t.id)));
    }, 2500);
  };

  return { tears, spawnTears };
}

export default function Tears({ tears, bearRef }) {
  const [positions, setPositions] = useState([]);

  useEffect(() => {
    if (bearRef?.current && tears.length) {
      const rect = bearRef.current.getBoundingClientRect();
      const parentRect = bearRef.current.closest('.card-container')?.getBoundingClientRect() || { left: 0, top: 0 };
      setPositions(tears.map(t => ({
        ...t,
        x: rect.left - parentRect.left + rect.width / 2 + t.offsetX,
        y: rect.top - parentRect.top + rect.height * 0.55,
      })));
    }
  }, [tears, bearRef]);

  return (
    <AnimatePresence>
      {positions.map(t => (
        <motion.div
          key={t.id}
          className="absolute pointer-events-none"
          style={{
            left: t.x,
            top: t.y,
            width: 8,
            height: 12,
            background: '#6ac5fe',
            borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
          }}
          initial={{ opacity: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: [0, 0.8, 0], y: 60, scale: 1 }}
          transition={{ duration: 1.5, delay: t.delay, ease: 'easeIn' }}
        />
      ))}
    </AnimatePresence>
  );
}
