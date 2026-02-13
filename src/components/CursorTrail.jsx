import { useEffect, memo } from 'react';

const trailEmojis = ['💕', '💗', '✨', '💖'];

const CursorTrail = memo(function CursorTrail() {
  useEffect(() => {
    const handler = (e) => {
      if (Math.random() > 0.9) {
        const el = document.createElement('div');
        el.textContent = trailEmojis[Math.floor(Math.random() * trailEmojis.length)];
        el.style.cssText = `
          position: fixed;
          left: ${e.clientX}px;
          top: ${e.clientY}px;
          pointer-events: none;
          z-index: 1000;
          font-size: 14px;
          transition: all 0.8s ease-out;
          opacity: 1;
          will-change: transform, opacity;
        `;
        document.body.appendChild(el);
        requestAnimationFrame(() => {
          el.style.transform = 'translateY(-35px) scale(0)';
          el.style.opacity = '0';
        });
        setTimeout(() => el.remove(), 850);
      }
    };
    window.addEventListener('mousemove', handler, { passive: true });
    return () => window.removeEventListener('mousemove', handler);
  }, []);

  return null; // No React DOM needed
});

export default CursorTrail;
