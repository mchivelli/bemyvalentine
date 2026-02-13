import { useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import FloatingHearts from './components/FloatingHearts';
import CursorTrail from './components/CursorTrail';
import ValentineCard from './components/ValentineCard';
import YesScreen from './components/YesScreen';

function App() {
  const [saidYes, setSaidYes] = useState(false);

  const handleYes = useCallback(() => {
    setSaidYes(true);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center relative">
      <FloatingHearts />
      <CursorTrail />

      <AnimatePresence mode="wait">
        {!saidYes ? (
          <ValentineCard key="card" onYes={handleYes} />
        ) : (
          <YesScreen key="yes" />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
