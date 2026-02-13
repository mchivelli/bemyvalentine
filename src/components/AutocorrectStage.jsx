import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Progressive hint bubbles as the user types each letter
const typingHints = [
  { match: 'n', text: 'Meintest du: nat\u00FCrlich?' },
  { match: 'ne', text: 'Fun Fact: \u201Ene\u201C (\u03BD\u03B5) bedeutet auf Griechisch \u201EJa\u201C' },
  { match: 'nei', text: 'NEIJAAAAAA? Schon?' },
];

// Phone-style autocorrect suggestion pills (clickable = Ja)
const suggestionPills = [
  'Ja, selbstverständlich',
  'NIMM MICH',
  'natürlich',
  'NIMM MICH 🔥',
  '✅',
];

// What the autocorrect rewrites to
const autocorrectTexts = [
  'Ja, selbstverst\u00E4ndlich \u2764\uFE0F',
  'NIMM MICH \uD83D\uDD25',
  'Ja bitte, sofort \uD83D\uDC95',
];

export default function AutocorrectStage({ onYes, onNext }) {
  const [inputValue, setInputValue] = useState('');
  const [corrected, setCorrected] = useState(false);
  const [showWeiter, setShowWeiter] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [hintText, setHintText] = useState(null);
  const [showPills, setShowPills] = useState(true);
  const [statusLabel, setStatusLabel] = useState('');
  const inputRef = useRef(null);
  const timerRef = useRef(null);
  const correctedRef = useRef(false);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  // Show progressive hints as user types
  useEffect(() => {
    if (corrected || correcting) return;
    const lower = inputValue.trim().toLowerCase();

    if (!lower) { setHintText(null); return; }

    // Find best matching hint (longest match)
    let best = null;
    for (let i = typingHints.length - 1; i >= 0; i--) {
      if (lower.startsWith(typingHints[i].match)) { best = typingHints[i]; break; }
    }
    setHintText(best);

    // Trigger autocorrect after pause
    if (timerRef.current) clearTimeout(timerRef.current);
    if (lower.length >= 4 || lower.startsWith('nein')) {
      timerRef.current = setTimeout(() => {
        if (!correctedRef.current) {
          correctedRef.current = true;
          setCorrecting(true);
          // setShowPills(false); // Valid modification: Keep pills visible so user can click them!
          const target = autocorrectTexts[Math.floor(Math.random() * autocorrectTexts.length)];
          animateCorrection(target);
        }
      }, 900);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [inputValue, corrected, correcting]);

  function animateCorrection(target) {
    setStatusLabel('Autokorrektur...');
    setHintText(null);
    const currentText = inputValue;
    let i = currentText.length;
    const eraseInterval = setInterval(() => {
      i--;
      if (i < 0) {
        clearInterval(eraseInterval);
        let j = 0;
        const typeInterval = setInterval(() => {
          j++;
          setInputValue(target.slice(0, j));
          if (j >= target.length) {
            clearInterval(typeInterval);
            setCorrected(true);
            setCorrecting(false);
            setStatusLabel('');
            setTimeout(() => setShowWeiter(true), 500);
          }
        }, 55);
      } else {
        setInputValue(currentText.slice(0, i));
      }
    }, 35);
  }

  // Clicking a suggestion pill = accept Ja
  function handlePillClick(pill) {
    setInputValue(pill);
    setCorrected(true);
    setShowPills(false);
    setHintText(null);
    onYes();
  }

  return (
    <div className="flex flex-col items-center gap-3 w-full">

      {/* Phone-style suggestion pills (clickable = Ja shortcut) */}
      <AnimatePresence>
        {showPills && inputValue.trim().length > 0 && (
          <motion.div
            className="flex gap-2 flex-wrap justify-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {suggestionPills.map((pill, idx) => (
              <motion.button
                key={idx}
                className="rounded-full cursor-pointer"
                style={{
                  padding: '6px 14px',
                  fontSize: '0.75rem',
                  fontFamily: 'Poppins, sans-serif',
                  border: '1px solid rgba(255, 100, 150, 0.25)',
                  background: 'rgba(255, 100, 150, 0.08)',
                  color: 'rgba(255, 180, 200, 0.85)',
                  fontWeight: 500,
                }}
                whileHover={{
                  scale: 1.08,
                  background: 'rgba(255, 100, 150, 0.2)',
                  borderColor: 'rgba(255, 100, 150, 0.5)',
                }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handlePillClick(pill)}
              >
                {pill}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hint bubble (fun facts per letter) */}
      <div style={{ minHeight: 26 }}>
        <AnimatePresence mode="wait">
          {hintText && !correcting && !corrected && (
            <motion.div
              key={hintText.match}
              className="text-center px-4 py-1"
              style={{
                fontSize: '0.75rem',
                fontFamily: 'Poppins, sans-serif',
                color: 'rgba(255, 160, 190, 0.7)',
                maxWidth: 340,
              }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {hintText.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input field */}
      <div className="relative w-full max-w-[320px]">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => {
            if (!corrected && !correcting) {
              const val = e.target.value;
              setInputValue(val);
              if (['ja', 'yes', 'ok'].includes(val.trim().toLowerCase())) {
                onYes();
              }
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault();
            e.stopPropagation(); // prevent window-level keyboard detection
          }}
          placeholder='Schreib hier "Nein"...'
          disabled={corrected || correcting}
          autoComplete="off"
          className="w-full outline-none"
          style={{
            padding: '14px 20px',
            fontSize: '1.1rem',
            fontFamily: 'Poppins, sans-serif',
            background: 'rgba(255, 255, 255, 0.06)',
            border: corrected
              ? '2px solid rgba(255, 51, 102, 0.6)'
              : '2px solid rgba(255, 100, 150, 0.25)',
            borderRadius: 16,
            color: corrected ? '#ff6b9d' : 'rgba(255, 200, 220, 0.9)',
            textAlign: 'center',
            letterSpacing: corrected ? '1px' : '0.5px',
            fontWeight: corrected ? 700 : 400,
            transition: 'all 0.3s ease',
          }}
        />

        {/* Status label */}
        <AnimatePresence>
          {statusLabel && (
            <motion.div
              className="absolute -top-6 left-0 right-0 text-center"
              style={{
                fontSize: '0.7rem',
                color: 'rgba(255, 150, 180, 0.6)',
                fontFamily: 'Poppins, sans-serif',
              }}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {statusLabel}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Corrected checkmark */}
        <AnimatePresence>
          {corrected && (
            <motion.div
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ fontSize: '1.2rem' }}
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            >
              {'\u2705'}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action buttons after correction */}
      <div className="flex gap-3 justify-center mt-2">
        <AnimatePresence>
          {showWeiter && (
            <>
              {/* NEW: Ja Button! */}
              <motion.button
                className="rounded-full font-bold cursor-pointer"
                style={{
                  padding: '12px 36px',
                  fontSize: '0.95rem',
                  fontFamily: 'Poppins, sans-serif',
                  border: 'none',
                  background: 'linear-gradient(135deg, #ff3366, #ff6b9d)',
                  color: 'white',
                  boxShadow: '0 4px 15px rgba(255, 51, 102, 0.4)',
                }}
                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                whileHover={{ scale: 1.05, boxShadow: '0 6px 20px rgba(255, 51, 102, 0.6)' }}
                whileTap={{ scale: 0.95 }}
                onClick={onYes}
              >
                Ja! 💖
              </motion.button>

              {/* Trotzdem Nein Button */}
              <motion.button
                className="rounded-full font-bold cursor-pointer"
                style={{
                  padding: '12px 36px',
                  fontSize: '0.95rem',
                  fontFamily: 'Poppins, sans-serif',
                  border: '2px solid rgba(255, 100, 150, 0.3)',
                  background: 'transparent',
                  color: 'rgba(255, 180, 200, 0.8)',
                }}
                initial={{ opacity: 0, y: 15, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
                whileHover={{ scale: 1.05, background: 'rgba(255, 100, 150, 0.1)' }}
                whileTap={{ scale: 0.95 }}
                onClick={onNext}
              >
                Trotzdem Nein {'\uD83D\uDE12'}
              </motion.button>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
