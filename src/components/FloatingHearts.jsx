import { useEffect, useRef, memo } from 'react';

const heartEmojis = ['💕', '💗', '💖', '💘', '❤️', '💝', '🩷', '✨', '🌸'];
const sparkleColors = ['#ff69b4', '#ff3366', '#c44dff', '#ffb3cc', '#fff'];

function createHeartEl() {
  const el = document.createElement('div');
  el.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
  el.style.cssText = `
    position: absolute;
    pointer-events: none;
    opacity: 0;
    left: ${Math.random() * 100}%;
    font-size: ${Math.random() * 18 + 12}px;
    animation: floatUp ${Math.random() * 8 + 10}s ${Math.random() * 3}s linear infinite;
    will-change: transform, opacity;
  `;
  return el;
}

function createSparkleEl() {
  const el = document.createElement('div');
  el.style.cssText = `
    position: fixed;
    width: 3px;
    height: 3px;
    border-radius: 50%;
    pointer-events: none;
    left: ${Math.random() * 100}vw;
    top: ${Math.random() * 100}vh;
    background: ${sparkleColors[Math.floor(Math.random() * sparkleColors.length)]};
    animation: sparkleAnim ${Math.random() * 1 + 1.5}s ${Math.random() * 3}s ease-in-out infinite;
    z-index: 1;
    will-change: transform, opacity;
  `;
  return el;
}

const FloatingHearts = memo(function FloatingHearts({ burst = false }) {
  const heartsRef = useRef(null);
  const sparklesRef = useRef(null);
  const initialized = useRef(false);

  // One-time setup: create all initial elements via DOM, no React state
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const heartsContainer = heartsRef.current;
    const sparklesContainer = sparklesRef.current;
    if (!heartsContainer || !sparklesContainer) return;

    // Create initial hearts (CSS animation loops forever, no JS needed)
    for (let i = 0; i < 12; i++) {
      heartsContainer.appendChild(createHeartEl());
    }

    // Create sparkles
    for (let i = 0; i < 15; i++) {
      sparklesContainer.appendChild(createSparkleEl());
    }

    // Slowly add a few more hearts over time, cap at 20
    let count = 12;
    const interval = setInterval(() => {
      if (count >= 20) { clearInterval(interval); return; }
      heartsContainer.appendChild(createHeartEl());
      count++;
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Burst mode: add extra hearts for celebration
  useEffect(() => {
    if (!burst || !heartsRef.current) return;
    for (let i = 0; i < 25; i++) {
      const el = createHeartEl();
      el.style.animationDuration = `${Math.random() * 4 + 4}s`;
      el.style.animationDelay = `${Math.random() * 0.5}s`;
      heartsRef.current.appendChild(el);
    }
  }, [burst]);

  return (
    <>
      <div
        ref={heartsRef}
        className="fixed inset-0 pointer-events-none overflow-hidden"
        style={{ zIndex: 0 }}
      />
      <div ref={sparklesRef} />
    </>
  );
});

export default FloatingHearts;
