import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { stages } from '../stages';
import NoButton from './NoButton';
import AutocorrectStage from './AutocorrectStage';
import Tears, { useTears } from './Tears';
import { useGhostTexts } from './GhostText';
import GhostTexts from './GhostText';

export default function ValentineCard({ onYes }) {
  const [stageIndex, setStageIndex] = useState(0);
  const [shaking, setShaking] = useState(false);
  const cardRef = useRef(null);
  const bearRef = useRef(null);
  const noPlaceholderRef = useRef(null);
  const yesBtnRef = useRef(null);
  const { tears, spawnTears } = useTears();
  const { ghosts, spawnGhost } = useGhostTexts();

  const stage = stages[Math.min(stageIndex, stages.length - 1)];
  const isAutocorrect = stage.type === 'autocorrect';

  // Yes button grows subtly — capped so it never gets huge
  const yesScale = Math.min(1 + stageIndex * 0.04, 1.35);
  const yesPadX = Math.min(48 + stageIndex * 3, 64);
  const yesPadY = 16;
  const yesFontSize = Math.min(1.15 + stageIndex * 0.04, 1.4);

  const shake = useCallback(() => {
    setShaking(true);
    setTimeout(() => setShaking(false), 600);
  }, []);

  const handleNoClick = useCallback(() => {
    setStageIndex(prev => Math.min(prev + 1, stages.length - 1));
    shake();
    if (stageIndex >= 1) spawnTears();
  }, [stageIndex, shake, spawnTears]);

  const handleAutocorrectDone = useCallback(() => {
    // Autocorrect "Weiter" button triggers yes
    onYes();
  }, [onYes]);

  // Keyboard detection — disabled during autocorrect stage (user needs to type)
  useEffect(() => {
    if (isAutocorrect) return;
    let typed = '';
    const handler = (e) => {
      typed += e.key.toLowerCase();
      if (typed.includes('nein') || typed.includes('no')) {
        typed = '';
        shake();
        spawnGhost(window.innerWidth / 2, window.innerHeight / 2, 'Tastatur geht auch nicht! ⌨️😂');
      }
      if (typed.includes('ja') || typed.includes('yes')) {
        onYes();
      }
      if (typed.length > 12) typed = typed.slice(-6);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [shake, spawnGhost, onYes, isAutocorrect]);

  // Right-click prevention
  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      spawnGhost(e.clientX, e.clientY, 'Rechtsklick? Netter Versuch! 😂');
    };
    window.addEventListener('contextmenu', handler);
    return () => window.removeEventListener('contextmenu', handler);
  }, [spawnGhost]);

  return (
    <>
      <GhostTexts ghosts={ghosts} />

      {/* Dramatic overlay */}
      <AnimatePresence>
        {stage.dramatic && (
          <motion.div
            className="fixed inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(circle, transparent 30%, rgba(0,0,0,0.5) 100%)',
              zIndex: 5,
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
          />
        )}
      </AnimatePresence>

      {/* Card */}
      <motion.div
        ref={cardRef}
        className="card-container relative"
        style={{
          zIndex: 10,
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 100, 150, 0.15)',
          borderRadius: 30,
          padding: '50px 60px',
          textAlign: 'center',
          maxWidth: 580,
          width: '90%',
          boxShadow: '0 0 60px rgba(255, 50, 100, 0.1), 0 0 120px rgba(255, 50, 100, 0.05), inset 0 0 60px rgba(255, 50, 100, 0.02)',
        }}
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
          x: shaking ? [0, -8, 8, -6, 6, -3, 0] : 0,
          rotate: shaking ? [0, -1, 1, -0.5, 0.5, 0] : 0,
        }}
        transition={shaking
          ? { duration: 0.6, ease: 'easeInOut' }
          : { duration: 1, ease: [0.16, 1, 0.3, 1] }
        }
      >
        {/* Gradient border glow */}
        <div
          className="absolute -inset-[2px] rounded-[31px] -z-10"
          style={{
            background: 'linear-gradient(45deg, #ff3366, #ff6b9d, #c44dff, #ff3366)',
            backgroundSize: '300% 300%',
            animation: 'borderGlow 4s ease infinite',
            opacity: 0.4,
          }}
        />

        {/* Bear emoji */}
        <motion.div
          ref={bearRef}
          className="inline-block"
          style={{
            fontSize: 90,
            animation: 'bearBounce 2s ease-in-out infinite',
            filter: 'drop-shadow(0 0 20px rgba(255, 100, 150, 0.3))',
          }}
          key={stage.bear}
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        >
          {stage.bear}
        </motion.div>

        {/* Tears */}
        <Tears tears={tears} bearRef={bearRef} />

        {/* Question */}
        <motion.h1
          className="mt-4 mb-2 leading-tight"
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: '2rem',
            fontWeight: 700,
            color: '#ffb3cc',
            textShadow: '0 0 30px rgba(255, 100, 150, 0.4)',
          }}
          key={stage.question}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {stage.question}
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          className="mb-5"
          style={{
            fontSize: '0.9rem',
            color: 'rgba(255, 180, 200, 0.6)',
            fontWeight: 300,
          }}
          key={stage.subtitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
        >
          {stage.subtitle}
        </motion.p>

        {/* Stage text */}
        <AnimatePresence mode="wait">
          {stage.stageText && (
            <motion.p
              key={stage.stageText}
              className="mb-4 italic"
              style={{
                fontSize: '0.85rem',
                color: 'rgba(255, 180, 200, 0.7)',
                minHeight: 24,
              }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {stage.stageText}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Interactive area — either buttons or autocorrect */}
        <div className="flex flex-col items-center gap-4 relative" style={{ minHeight: 80 }}>
          {isAutocorrect ? (
            <AutocorrectStage
              key={stageIndex}
              onYes={handleAutocorrectDone}
              onNext={() => handleNoClick()}
            />
          ) : (
            <div className="flex gap-5 justify-center items-center flex-wrap">
              {/* Yes Button */}
              <motion.button
                ref={yesBtnRef}
                className="rounded-full font-bold cursor-pointer relative overflow-hidden"
                style={{
                  padding: `${yesPadY}px ${yesPadX}px`,
                  fontSize: `${yesFontSize}rem`,
                  fontFamily: 'Poppins, sans-serif',
                  border: 'none',
                  background: 'linear-gradient(135deg, #ff3366, #ff6b9d)',
                  color: 'white',
                  boxShadow: '0 4px 25px rgba(255, 51, 102, 0.4)',
                  letterSpacing: '0.5px',
                  zIndex: 5,
                  animation: stage.yesGlow ? 'yesGlow 1.5s ease-in-out infinite' : undefined,
                }}
                whileHover={{ scale: 1.1, boxShadow: '0 6px 35px rgba(255, 51, 102, 0.6)' }}
                whileTap={{ scale: 0.95 }}
                animate={{ scale: yesScale }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                onClick={onYes}
              >
                {/* Shimmer effect */}
                <motion.div
                  className="absolute inset-0"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                  }}
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
                />
                <span className="relative z-10">Ja! 💕</span>
              </motion.button>

              {/* Placeholder where No button will overlay */}
              <div ref={noPlaceholderRef} style={{ minWidth: 100, minHeight: 45 }} />
            </div>
          )}
        </div>
      </motion.div>

      {/* No Button — rendered OUTSIDE card to avoid backdrop-filter breaking position:fixed */}
      {!isAutocorrect && (
        <NoButton
          stage={stage}
          stageIndex={stageIndex}
          onNoClick={handleNoClick}
          onYes={onYes}
          spawnGhost={spawnGhost}
          cardRef={cardRef}
          placeholderRef={noPlaceholderRef}
          yesBtnRef={yesBtnRef}
        />
      )}
    </>
  );
}
