import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';

let ghostId = 0;

export function useGhostTexts() {
  const [ghosts, setGhosts] = useState([]);

  const spawnGhost = (x, y, text) => {
    const id = ++ghostId;
    setGhosts(prev => [...prev, { id, x, y, text }]);
    setTimeout(() => {
      setGhosts(prev => prev.filter(g => g.id !== id));
    }, 1800);
  };

  return { ghosts, spawnGhost };
}

export default function GhostTexts({ ghosts }) {
  return (
    <AnimatePresence>
      {ghosts.map(g => (
        <motion.div
          key={g.id}
          className="fixed pointer-events-none font-semibold"
          style={{
            left: g.x,
            top: g.y,
            zIndex: 200,
            fontFamily: 'Poppins, sans-serif',
            fontSize: '1rem',
            color: 'rgba(255, 180, 200, 0.8)',
          }}
          initial={{ opacity: 0.9, y: 0, scale: 1 }}
          animate={{ opacity: 0, y: -80, scale: 1.5 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.8, ease: 'easeOut' }}
        >
          {g.text}
        </motion.div>
      ))}
    </AnimatePresence>
  );
}
