import { useRef, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ghostMessages } from '../stages';

function getGhostMsg() {
  return ghostMessages[Math.floor(Math.random() * ghostMessages.length)];
}

const baseBtnStyle = {
  position: 'fixed',
  padding: '12px 32px',
  fontSize: '0.9rem',
  fontFamily: 'Poppins, sans-serif',
  border: '2px solid rgba(255, 100, 150, 0.3)',
  background: 'transparent',
  color: 'rgba(255, 180, 200, 0.7)',
  borderRadius: '50px',
  fontWeight: 600,
  cursor: 'pointer',
  userSelect: 'none',
  zIndex: 50,
  transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
  willChange: 'transform, left, top',
};

// ============ VIEWPORT SAFETY ============
// Check overlap with Yes button
function checkYesOverlap(x, y, w, h, yesRect) {
  if (!yesRect) return false;
  const pad = 20; // Buffer around Yes button
  return (
    x < yesRect.right + pad &&
    x + w > yesRect.left - pad &&
    y < yesRect.bottom + pad &&
    y + h > yesRect.top - pad
  );
}

// Clamp any position so the button is ALWAYS fully visible on screen AND doesn't overlap Yes
function clampToViewport(x, y, btnW = 120, btnH = 45, yesRect = null) {
  const pad = 20; // Safe distance from screen edge
  let safeX = Math.max(pad, Math.min(window.innerWidth - btnW - pad, x));
  let safeY = Math.max(pad, Math.min(window.innerHeight - btnH - pad, y));

  // If overlaps Yes, try to push away
  if (yesRect && checkYesOverlap(safeX, safeY, btnW, btnH, yesRect)) {
    // Simple strategy: if center of No is above center of Yes, move up, etc.
    const yesCx = yesRect.left + yesRect.width / 2;
    const yesCy = yesRect.top + yesRect.height / 2;
    const btnCx = safeX + btnW / 2;
    const btnCy = safeY + btnH / 2;

    if (Math.abs(btnCy - yesCy) > Math.abs(btnCx - yesCx)) {
      safeY = btnCy < yesCy ? yesRect.top - btnH - pad : yesRect.bottom + pad;
    } else {
      safeX = btnCx < yesCx ? yesRect.left - btnW - pad : yesRect.right + pad;
    }
    // Re-clamp to screen just in case force-move pushed it out (edge case)
    safeX = Math.max(pad, Math.min(window.innerWidth - btnW - pad, safeX));
    safeY = Math.max(pad, Math.min(window.innerHeight - btnH - pad, safeY));
  }
  return { x: safeX, y: safeY };
}

// Get a random position on screen, guaranteed visible, avoiding a "danger zone" around cursor
function safeRandomPos(cursorX, cursorY, yesRect) {
  const pad = 80;
  let x, y, attempts = 0;
  do {
    x = pad + Math.random() * (window.innerWidth - pad * 2 - 120);
    y = pad + Math.random() * (window.innerHeight - pad * 2 - 50);
    attempts++;
  } while (attempts < 50 && (
    (cursorX && Math.abs(x - cursorX) < 150 && Math.abs(y - cursorY) < 150) ||
    (yesRect && checkYesOverlap(x, y, 120, 45, yesRect))
  ));
  return clampToViewport(x, y, 120, 45, yesRect);
}

export default function NoButton({ stage, stageIndex, onNoClick, onYes, spawnGhost, cardRef, placeholderRef, yesBtnRef }) {
  const btnRef = useRef(null);
  const hoverCountRef = useRef(0);
  const shrinkRef = useRef(1);
  const textSwappedRef = useRef(false);
  const isEscapedRef = useRef(false); // tracks if button has left the card
  const enterListenerRef = useRef(null);
  const leaveListenerRef = useRef(null);
  const translateRef = useRef({ x: 0, y: 0 });
  const intervalRef = useRef(null); // for drunk-walk / magnet-repel cleanup

  const [clones, setClones] = useState([]);
  const [neinRain, setNeinRain] = useState([]);
  const [hidden, setHidden] = useState(false);
  const [btnText, setBtnText] = useState(stage.noText);

  // Hoisted hooks
  const spinTimeoutRef = useRef(null);
  const [spinBlocked, setSpinBlocked] = useState(false);
  const tinyPlacedRef = useRef(false);


  // Reset everything when stage changes
  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;

    hoverCountRef.current = 0;
    shrinkRef.current = 1;
    textSwappedRef.current = false;
    isEscapedRef.current = false;
    translateRef.current = { x: 0, y: 0 };
    tinyPlacedRef.current = false;
    setSpinBlocked(false);
    lastGhostTimeRef.current = 0;

    // Clear difficulty timeout


    // Clear any running intervals (drunk-walk, magnet, dance)
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (spinTimeoutRef.current) { clearTimeout(spinTimeoutRef.current); spinTimeoutRef.current = null; }

    // Remove old text-swap listeners
    if (enterListenerRef.current) btn.removeEventListener('mouseenter', enterListenerRef.current);
    if (leaveListenerRef.current) btn.removeEventListener('mouseleave', leaveListenerRef.current);
    enterListenerRef.current = null;
    leaveListenerRef.current = null;

    // Position over the placeholder inside the card
    const ph = placeholderRef?.current;
    if (ph) {
      const r = ph.getBoundingClientRect();
      btn.style.position = 'fixed';
      btn.style.left = `${r.left}px`;
      btn.style.top = `${r.top}px`;
    } else {
      btn.style.position = 'fixed';
      btn.style.left = '50%';
      btn.style.top = '50%';
    }
    btn.style.transform = 'none';
    btn.style.opacity = '1';
    btn.style.background = 'transparent';
    btn.style.color = 'rgba(255, 180, 200, 0.7)';
    btn.style.borderColor = 'rgba(255, 100, 150, 0.3)';
    btn.style.animation = 'none';
    btn.style.zIndex = '50';
    btn.style.fontSize = '0.9rem';
    btn.style.padding = '12px 32px';
    btn.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';

    setClones([]);
    setNeinRain([]);
    setHidden(stage.hideNo || false);
    setBtnText(stage.noText);
    setBtnText(stage.noText);

    if (stage.evasion === 'nein-rain') {
      startNeinRain();
    }

    // Jelly stage: continuous trembling via JS interval
    if (stage.evasion === 'jelly') {
      intervalRef.current = setInterval(() => {
        if (!btn) return;
        const tx = translateRef.current.x + (Math.random() - 0.5) * 5;
        const ty = translateRef.current.y + (Math.random() - 0.5) * 4;
        const sk = (Math.random() - 0.5) * 4;
        btn.style.transition = 'transform 0.1s ease-out';
        btn.style.transform = `translate(${tx}px, ${ty}px) skew(${sk}deg)`;
      }, 120);
    }
  }, [stageIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // ============ SAFE POSITIONING ============

  function moveToFixedSafe(x, y) {
    const btn = btnRef.current;
    if (!btn) return;
    const yesRect = yesBtnRef?.current?.getBoundingClientRect();
    const safe = clampToViewport(x, y, 120, 45, yesRect);
    // Button is already position:fixed (rendered outside card)
    btn.style.left = `${safe.x}px`;
    btn.style.top = `${safe.y}px`;
    btn.style.transform = 'none'; // clear any translate offsets
    translateRef.current = { x: 0, y: 0 };
    isEscapedRef.current = true;
  }

  // ============ EVASION FUNCTIONS ============
  // RULE: Button ALWAYS visible. ALL card-level evasions use transform:translate (no position changes = no teleporting)
  // translateRef accumulates the total offset from the button's natural position

  function calcDodge(e, force) {
    const btn = btnRef.current;
    if (!btn) return { dx: 0, dy: 0 };
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = cx - e.clientX;
    let dy = cy - e.clientY;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    dx = (dx / dist) * force;
    dy = (dy / dist) * force * 0.6;
    return { dx, dy };
  }

  function applyTranslate(extra = '') {
    const btn = btnRef.current;
    if (!btn) return;
    const { x, y } = translateRef.current;
    btn.style.transform = `translate(${x}px, ${y}px)${extra}`;
  }

  function gentleDodge(e) {
    // Moves from the FIRST hover — starts small, escalates
    const hc = hoverCountRef.current;

    // If easy (after 5 evasions), cap the force
    const force = hc > 5 ? 30 : Math.min(20 + hc * 25, 140);
    const { dx, dy } = calcDodge(e, force);
    translateRef.current.x += dx;
    translateRef.current.y += dy;
    // Clamp so it doesn't fly out of the card area
    translateRef.current.x = Math.max(-180, Math.min(180, translateRef.current.x));
    translateRef.current.y = Math.max(-80, Math.min(80, translateRef.current.y));
    applyTranslate();
  }

  function dodge(e) {
    // Bigger, more dramatic dodge — still uses translate
    // If easy, reduce force
    const force = hoverCountRef.current > 5 ? 40 : 160;
    const { dx, dy } = calcDodge(e, force);
    translateRef.current.x += dx;
    translateRef.current.y += dy;
    translateRef.current.x = Math.max(-220, Math.min(220, translateRef.current.x));
    translateRef.current.y = Math.max(-100, Math.min(120, translateRef.current.y));
    applyTranslate();
  }

  function teleport(e) {
    // Quick shrink → jump to random offset → pop back
    const btn = btnRef.current;
    if (!btn) return;

    btn.style.transition = 'transform 0.1s ease-in';
    applyTranslate(' scale(0.15) rotate(180deg)');

    setTimeout(() => {
      // Jump to a new random offset
      translateRef.current.x = (Math.random() - 0.5) * 300;
      translateRef.current.y = (Math.random() - 0.3) * 120;
      btn.style.transition = 'none';
      applyTranslate(' scale(0.15) rotate(-180deg)');

      requestAnimationFrame(() => {
        btn.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        applyTranslate(' scale(1) rotate(0deg)');
      });
    }, 120);
  }

  function shrinkDodge(e) {
    if (hoverCountRef.current > 5) {
      const { dx, dy } = calcDodge(e, 30);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      applyTranslate();
      return;
    }
    shrinkRef.current = Math.max(0.55, shrinkRef.current - 0.07);
    const { dx, dy } = calcDodge(e, 160);
    translateRef.current.x += dx;
    translateRef.current.y += dy;
    translateRef.current.x = Math.max(-220, Math.min(220, translateRef.current.x));
    translateRef.current.y = Math.max(-100, Math.min(120, translateRef.current.y));
    applyTranslate(` scale(${shrinkRef.current})`);
  }

  // --- EVASION: jelly (wobbles like jelly, hard to aim) ---
  // The tremble interval (started in reset) handles the visual shaking.
  // On hover, we just update the base position — the interval trembles around it.
  function jelly(e) {
    const { dx, dy } = calcDodge(e, 100);
    translateRef.current.x += dx;
    translateRef.current.y += dy;
    translateRef.current.x = Math.max(-160, Math.min(160, translateRef.current.x));
    translateRef.current.y = Math.max(-80, Math.min(80, translateRef.current.y));
    // Interval picks up the new position automatically
  }

  // --- EVASION: mirror-dodge (fakeout: moves TOWARD cursor briefly, then SNAPS away) ---
  function mirrorDodge(e) {
    const btn = btnRef.current;
    if (!btn) return;

    if (hoverCountRef.current > 5) {
      const { dx, dy } = calcDodge(e, 30);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      applyTranslate();
      return;
    }

    const { dx, dy } = calcDodge(e, 130);
    // Step 1: fake-out — move TOWARD cursor (negate the dodge)
    const fakeX = translateRef.current.x - dx * 0.4;
    const fakeY = translateRef.current.y - dy * 0.3;
    btn.style.transition = 'transform 0.12s ease-out';
    btn.style.transform = `translate(${fakeX}px, ${fakeY}px)`;
    // Step 2: after brief pause, SNAP away hard
    setTimeout(() => {
      if (!btn) return;
      translateRef.current.x += dx * 1.3;
      translateRef.current.y += dy * 1.0;
      translateRef.current.x = Math.max(-220, Math.min(220, translateRef.current.x));
      translateRef.current.y = Math.max(-100, Math.min(100, translateRef.current.y));
      btn.style.transition = 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
      applyTranslate();
    }, 130);
  }

  // --- EVASION: magnet-repel (button slides away continuously from cursor) ---
  function magnetRepel(e) {
    const btn = btnRef.current;
    if (!btn) return;
    if (!isEscapedRef.current) {
      const p = safeRandomPos(e?.clientX, e?.clientY);
      moveToFixedSafe(p.x, p.y);
    }
    // Smoothly push away from cursor
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = cx - (e?.clientX || cx);
    let dy = cy - (e?.clientY || cy);
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const pushForce = Math.max(60, 200 - dist); // stronger when closer
    dx = (dx / dist) * pushForce;
    dy = (dy / dist) * pushForce * 0.7;
    const newPos = clampToViewport(rect.left + dx, rect.top + dy);
    btn.style.transition = 'left 0.25s ease-out, top 0.25s ease-out';
    btn.style.left = `${newPos.x}px`;
    btn.style.top = `${newPos.y}px`;
  }

  // --- NEW EVASION: zigzag (rapid back-and-forth on screen) ---
  function zigzag(e) {
    const btn = btnRef.current;
    if (!btn) return;
    if (!isEscapedRef.current) {
      const yesRect = yesBtnRef?.current?.getBoundingClientRect();
      const p = safeRandomPos(e?.clientX, e?.clientY, yesRect);
      moveToFixedSafe(p.x, p.y);
    }
    // Rapid 3-step zigzag
    const yesRect = yesBtnRef?.current?.getBoundingClientRect();
    const positions = [safeRandomPos(e?.clientX, e?.clientY, yesRect), safeRandomPos(null, null, yesRect), safeRandomPos(null, null, yesRect)];
    let i = 0;
    const step = () => {
      if (!btn || i >= positions.length) return;
      const safe = positions[i];
      btn.style.transition = 'all 0.15s linear';
      btn.style.left = `${safe.x}px`;
      btn.style.top = `${safe.y}px`;
      i++;
      setTimeout(step, 160);
    };
    step();
  }

  // --- NEW EVASION: drunk-walk (button wanders on its own) ---
  function drunkWalk(e) {
    const btn = btnRef.current;
    if (!btn) return;
    if (!isEscapedRef.current) {
      const p = safeRandomPos(e?.clientX, e?.clientY);
      moveToFixedSafe(p.x, p.y);
    }
    // Start random wandering if not already
    if (!intervalRef.current) {
      intervalRef.current = setInterval(() => {
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const wobX = (Math.random() - 0.5) * 120;
        const wobY = (Math.random() - 0.5) * 80;
        const newPos = clampToViewport(rect.left + wobX, rect.top + wobY);
        const tilt = (Math.random() - 0.5) * 25;
        btn.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
        btn.style.left = `${newPos.x}px`;
        btn.style.top = `${newPos.y}px`;
        btn.style.transform = `rotate(${tilt}deg)`;
      }, 700);
    }
  }

  // --- NEW EVASION: emoji-spam (button stays put but spams emojis) ---
  function emojiSpam(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // Tiny shake to show interaction
    const x = (Math.random() - 0.5) * 5;
    const y = (Math.random() - 0.5) * 5;
    btn.style.transform = `translate(${x}px, ${y}px)`;

    // Spam ghosts!
    const count = Math.floor(Math.random() * 3) + 2;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        spawnGhost(
          (e.clientX || btn.getBoundingClientRect().left) + (Math.random() - 0.5) * 50,
          (e.clientY || btn.getBoundingClientRect().top) - 50 + (Math.random() - 0.5) * 50,
          getGhostMsg()
        );
      }, i * 100);
    }
  }

  // --- NEW EVASION: shake-move (shakes and slowly drifts away) ---
  function shakeMove(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // Drifts away from cursor
    const { dx, dy } = calcDodge(e, 60);
    translateRef.current.x += dx;
    translateRef.current.y += dy;

    // Clamp
    translateRef.current.x = Math.max(-150, Math.min(150, translateRef.current.x));
    translateRef.current.y = Math.max(-80, Math.min(80, translateRef.current.y));

    // Apply shake + move
    const shakeX = (Math.random() - 0.5) * 10;
    const shakeY = (Math.random() - 0.5) * 10;
    const rot = (Math.random() - 0.5) * 10;

    btn.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)';
    applyTranslate(` translate(${shakeX}px, ${shakeY}px) rotate(${rot}deg)`);
  }

  // --- NEW EVASION: hard-then-easy ---
  function hardThenEasy(e) {
    if (hoverCountRef.current <= 5) {
      teleport(e); // IMPOSSIBLE to click
    } else {
      // Now it's easy - just a little nudge or nothing
      const { dx, dy } = calcDodge(e, 10);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      applyTranslate();
    }
  }

  // --- NEW EVASION: teleport-right (teleports once to the right) ---
  function teleportRight(e) {
    const btn = btnRef.current;
    if (!btn) return;
    // Only teleport once (first hover)
    if (hoverCountRef.current > 1) return;

    btn.style.transition = 'transform 0.15s ease-in';
    applyTranslate(' scale(0.2) rotate(90deg)');

    setTimeout(() => {
      // Jump to the right
      translateRef.current.x += 200;
      translateRef.current.y += (Math.random() - 0.5) * 60;
      btn.style.transition = 'none';
      applyTranslate(' scale(0.2) rotate(-90deg)');

      requestAnimationFrame(() => {
        btn.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        applyTranslate(' scale(1) rotate(0deg)');
      });
    }, 150);
  }

  // --- NEW EVASION: teleport-twice (teleports away twice consecutively) ---
  function teleportTwice(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // If easy (after 5 evasions), barely move
    if (hoverCountRef.current > 5) {
      const { dx, dy } = calcDodge(e, 30);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      applyTranslate();
      return;
    }

    // First teleport
    btn.style.transition = 'transform 0.12s ease-in';
    applyTranslate(' scale(0.15) rotate(120deg)');

    setTimeout(() => {
      translateRef.current.x = (Math.random() - 0.5) * 280;
      translateRef.current.y = (Math.random() - 0.3) * 100;
      btn.style.transition = 'none';
      applyTranslate(' scale(0.15) rotate(-120deg)');

      requestAnimationFrame(() => {
        btn.style.transition = 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';
        applyTranslate(' scale(1) rotate(0deg)');

        // Second teleport after a brief pause
        setTimeout(() => {
          btn.style.transition = 'transform 0.12s ease-in';
          applyTranslate(' scale(0.15) rotate(-120deg)');

          setTimeout(() => {
            translateRef.current.x = (Math.random() - 0.5) * 280;
            translateRef.current.y = (Math.random() - 0.3) * 100;
            btn.style.transition = 'none';
            applyTranslate(' scale(0.15) rotate(120deg)');

            requestAnimationFrame(() => {
              btn.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
              applyTranslate(' scale(1) rotate(0deg)');
            });
          }, 120);
        }, 200);
      });
    }, 120);
  }

  // --- NEW EVASION: spin-5sec (spins for 5 seconds, then allows click) ---
  // --- NEW EVASION: spin-5sec (spins for 5 seconds, then allows click) ---
  function spin5sec(e) {
    const btn = btnRef.current;
    if (!btn) return;

    if (hoverCountRef.current > 5) {
      // Easy mode: stop spinning, mild dodge
      btn.style.animation = 'none';
      const { dx, dy } = calcDodge(e, 30);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      applyTranslate();
      return;
    }

    if (!spinBlocked) {
      setSpinBlocked(true);
      btn.style.animation = 'noSpin 0.3s linear infinite';
      const { dx, dy } = calcDodge(e, 200);
      translateRef.current.x += dx;
      translateRef.current.y += dy;

      // Strict dynamic clamp based on viewport to prevent off-screen
      const maxW = window.innerWidth / 2 - 40;
      const maxH = window.innerHeight / 2 - 40;
      translateRef.current.x = Math.max(-maxW, Math.min(maxW, translateRef.current.x));
      translateRef.current.y = Math.max(-maxH, Math.min(maxH, translateRef.current.y));

      applyTranslate();

      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      // Let it spin for 2 seconds then stop
      spinTimeoutRef.current = setTimeout(() => {
        setSpinBlocked(false);
        if (btn) btn.style.animation = 'none';
      }, 2000);
    }
  }

  // --- NEW EVASION: shake-move-triple (jitters while moving away 2-3 times) ---
  function shakeMoveTriple(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // If easy, just gentle dodge
    if (hoverCountRef.current > 5) {
      const { dx, dy } = calcDodge(e, 40);
      translateRef.current.x += dx;
      translateRef.current.y += dy;
      translateRef.current.x = Math.max(-150, Math.min(150, translateRef.current.x));
      translateRef.current.y = Math.max(-80, Math.min(80, translateRef.current.y));
      applyTranslate();
      return;
    }

    // Drifts away from cursor
    const { dx, dy } = calcDodge(e, 70);
    translateRef.current.x += dx;
    translateRef.current.y += dy;
    translateRef.current.x = Math.max(-150, Math.min(150, translateRef.current.x));
    translateRef.current.y = Math.max(-80, Math.min(80, translateRef.current.y));

    // Rapid jitter sequence
    let jitterCount = 0;
    const maxJitters = 2 + Math.floor(Math.random() * 2); // 2-3 jitters
    const jitterInterval = setInterval(() => {
      if (!btn || jitterCount >= maxJitters) {
        clearInterval(jitterInterval);
        btn.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)';
        applyTranslate();
        return;
      }

      const shakeX = (Math.random() - 0.5) * 15;
      const shakeY = (Math.random() - 0.5) * 15;
      const rot = (Math.random() - 0.5) * 12;

      btn.style.transition = 'transform 0.08s ease-out';
      applyTranslate(` translate(${shakeX}px, ${shakeY}px) rotate(${rot}deg)`);
      jitterCount++;
    }, 90);
  }

  // --- NEW EVASION: magnet (magnetic distance-based repulsion) ---
  function magnet(e) {
    const btn = btnRef.current;
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = cx - (e?.clientX || cx);
    let dy = cy - (e?.clientY || cy);
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    // Magnetic distance: stronger repulsion when closer
    let magneticDistance = 180;

    // If easy (after 5 evasions), reduce range drastically
    if (hoverCountRef.current > 5) {
      magneticDistance = 60;
    }
    if (dist < magneticDistance) {
      const repelForce = (magneticDistance - dist) / 2;
      dx = (dx / dist) * repelForce;
      dy = (dy / dist) * repelForce * 0.7;

      translateRef.current.x += dx;
      translateRef.current.y += dy;
      translateRef.current.x = Math.max(-220, Math.min(220, translateRef.current.x));
      translateRef.current.y = Math.max(-100, Math.min(120, translateRef.current.y));

      btn.style.transition = 'transform 0.2s ease-out';
      applyTranslate();
    }
  }

  // --- NEW EVASION: dance (continuous left-right dance, no evasion) ---
  function dance(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // Start dancing animation if not already
    if (!intervalRef.current) {
      let danceStep = 0;
      const danceDistance = 80;
      intervalRef.current = setInterval(() => {
        if (!btn) return;
        danceStep += 0.8; // Faster step increment
        const xOffset = Math.sin(danceStep) * danceDistance;
        const bounce = Math.abs(Math.cos(danceStep)) * 15;

        btn.style.transition = 'transform 0.12s linear'; // Faster transition
        btn.style.transform = `translate(${xOffset}px, ${-bounce}px) rotate(${xOffset / 5}deg)`;
      }, 120); // Much faster interval
    }
  }

  // --- NEW EVASION: tiny-corner (shrinks to microscopic in a corner, still clickable) ---
  function tinyCorner(e) {
    const btn = btnRef.current;
    if (!btn) return;

    // Only place once, then don't evade anymore
    if (tinyPlacedRef.current) return;

    tinyPlacedRef.current = true;
    // Pick a corner
    const corners = [
      { x: 15, y: 15 },
      { x: window.innerWidth - 80, y: 15 },
      { x: 15, y: window.innerHeight - 40 },
      { x: window.innerWidth - 80, y: window.innerHeight - 40 },
    ];
    const corner = corners[Math.floor(Math.random() * corners.length)];
    moveToFixedSafe(corner.x, corner.y);
    btn.style.transition = 'all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)';
    btn.style.transform = 'scale(0.35)';
    btn.style.fontSize = '0.5rem';
    btn.style.padding = '4px 10px';
    btn.style.opacity = '0.6';
  }

  function screenEscape(e) {
    const btn = btnRef.current;
    if (!btn) return;
    const p = safeRandomPos(e?.clientX, e?.clientY);
    // Smooth visible flight
    btn.style.transition = 'left 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)';
    moveToFixedSafe(p.x, p.y);
  }

  function spinEscape(e) {
    const btn = btnRef.current;
    if (!btn) return;
    const p = safeRandomPos(e?.clientX, e?.clientY);
    moveToFixedSafe(p.x, p.y);
    btn.style.animation = 'noSpin 0.4s linear infinite';
    setTimeout(() => {
      if (btn) btn.style.animation = 'noDizzy 0.8s ease-in-out infinite';
    }, 700);
  }

  function cloneTrap(e) {
    screenEscape(e);
    const newClones = Array.from({ length: 6 }, (_, i) => {
      const cp = safeRandomPos();
      return {
        id: Date.now() + i,
        text: ['Ja! 💕', 'Ja bitte! 🥺', 'Na gut, Ja!', 'OK Ja! 💖', 'Jaaa! 🎉', 'Definitiv Ja! 💗'][i],
        x: cp.x,
        y: cp.y,
      };
    });
    setClones(newClones);
    setTimeout(() => setClones([]), 10000);
  }

  function textSwap(e) {
    screenEscape(e);
    textSwappedRef.current = true;
    const btn = btnRef.current;
    if (!btn) return;

    // Clean up any old listeners
    if (enterListenerRef.current) btn.removeEventListener('mouseenter', enterListenerRef.current);
    if (leaveListenerRef.current) btn.removeEventListener('mouseleave', leaveListenerRef.current);

    const onEnter = () => {
      btn.textContent = 'Ja! 💕';
      btn.style.background = 'linear-gradient(135deg, #ff3366, #ff6b9d)';
      btn.style.color = 'white';
      btn.style.borderColor = 'transparent';
    };
    const onLeave = () => {
      btn.textContent = stage.noText;
      btn.style.background = 'transparent';
      btn.style.color = 'rgba(255, 180, 200, 0.7)';
      btn.style.borderColor = 'rgba(255, 100, 150, 0.3)';
    };
    enterListenerRef.current = onEnter;
    leaveListenerRef.current = onLeave;
    btn.addEventListener('mouseenter', onEnter);
    btn.addEventListener('mouseleave', onLeave);
  }

  function gravityFall(e) {
    // Button wobbles and "tries to fall" but keeps bouncing back — always visible!
    const btn = btnRef.current;
    if (!btn) return;
    const p = safeRandomPos(e?.clientX, e?.clientY);
    moveToFixedSafe(p.x, p.y);

    // Wobble + tilt like it's being pulled by gravity
    let step = 0;
    const wobble = () => {
      if (!btn || step > 8) {
        // After wobbling, shrink a bit and settle in a corner
        if (btn) {
          const corner = safeRandomPos(e?.clientX, e?.clientY);
          btn.style.transition = 'all 0.5s ease-in-out';
          btn.style.left = `${corner.x}px`;
          btn.style.top = `${corner.y}px`;
          btn.style.transform = 'scale(0.6) rotate(-10deg)';
          btn.style.fontSize = '0.7rem';
          btn.style.padding = '6px 16px';
        }
        return;
      }
      step++;
      const tilt = (step % 2 === 0 ? 1 : -1) * (10 + step * 5);
      const drop = Math.min(step * 15, 60);
      btn.style.transition = 'all 0.2s ease-in-out';
      btn.style.transform = `rotate(${tilt}deg) translateY(${drop}px)`;
      setTimeout(wobble, 250);
    };
    setTimeout(wobble, 100);
  }

  function startNeinRain() {
    setHidden(true);
    const rains = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      text: ['Nein', 'Nö', 'Nope', 'Neee'][Math.floor(Math.random() * 4)],
      left: Math.random() * 100,
      duration: Math.random() * 3 + 3,
      delay: Math.random() * 2,
    }));
    setNeinRain(rains);
    setTimeout(() => setNeinRain([]), 7000);
  }

  const lastGhostTimeRef = useRef(0);
  const difficultyTimeoutRef = useRef(null);

  // ============ MASTER EVASION HANDLER ============
  const handleEvasion = useCallback((e) => {
    if (!btnRef.current || hidden) return;
    hoverCountRef.current++;

    // Ghost spam reduction: only show if cooldown passed AND hover threshold met
    const now = Date.now();
    const ghostThreshold = stage.evasion === 'gentle-dodge' ? 6 : 5;

    if (hoverCountRef.current > ghostThreshold && e) {
      if (now - lastGhostTimeRef.current > 1200) { // 1.2s cooldown
        spawnGhost(e.clientX + 15, e.clientY - 20, getGhostMsg());
        lastGhostTimeRef.current = now;
      }
    }

    switch (stage.evasion) {
      case 'gentle-dodge': gentleDodge(e); break;
      case 'dodge': dodge(e); break;
      case 'teleport': teleport(e); break;
      case 'teleport-right': teleportRight(e); break;
      case 'teleport-twice': teleportTwice(e); break;
      case 'spin-5sec': spin5sec(e); break;
      case 'shake-move-triple': shakeMoveTriple(e); break;
      case 'jelly': jelly(e); break;
      case 'mirror-dodge': mirrorDodge(e); break;
      case 'shrink-dodge': shrinkDodge(e); break;
      case 'magnet': magnet(e); break;
      case 'magnet-repel': magnetRepel(e); break;
      case 'screen-escape': screenEscape(e); break;
      case 'zigzag': zigzag(e); break;
      case 'spin-escape': spinEscape(e); break;
      case 'drunk-walk': drunkWalk(e); break;
      case 'clone-trap': cloneTrap(e); break;
      case 'text-swap': textSwap(e); break;
      case 'gravity-fall': gravityFall(e); break;
      case 'tiny-corner': tinyCorner(e); break;
      case 'emoji-spam': emojiSpam(e); break;
      case 'shake-move': shakeMove(e); break;
      case 'dance': dance(e); break;
      case 'hard-then-easy': hardThenEasy(e); break;
    }
  }, [stage, hidden, spawnGhost, spinBlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Proximity detection for stages where button escapes to screen
  const needsProximity = ['magnet', 'magnet-repel', 'screen-escape', 'zigzag', 'spin-escape', 'drunk-walk', 'clone-trap', 'text-swap', 'gravity-fall', 'tiny-corner'].includes(stage.evasion);
  useEffect(() => {
    if (!needsProximity || hidden) return;
    const handler = (e) => {
      const btn = btnRef.current;
      if (!btn) return;
      // For magnet, always track. For others, only after escaped
      if (stage.evasion !== 'magnet' && !isEscapedRef.current) return;
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.sqrt((e.clientX - cx) ** 2 + (e.clientY - cy) ** 2);
      if (dist < 140) handleEvasion(e);
    };
    const touchHandler = (e) => {
      if (e.touches.length > 0) {
        const touch = { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
        handler(touch);
      }
    };
    window.addEventListener('mousemove', handler, { passive: true });
    window.addEventListener('touchmove', touchHandler, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handler);
      window.removeEventListener('touchmove', touchHandler);
    };
  }, [needsProximity, handleEvasion, hidden, stage.evasion]);

  const handleClick = (e) => {
    if (textSwappedRef.current && btnRef.current?.textContent?.includes('Ja')) {
      onYes();
      return;
    }
    if (Math.random() < 0.3) spawnGhost(e.clientX + 10, e.clientY - 25, getGhostMsg());
    onNoClick();
  };

  return (
    <>
      {/* Nein Rain */}
      <AnimatePresence>
        {neinRain.map(r => (
          <motion.div
            key={r.id}
            className="fixed pointer-events-none font-semibold"
            style={{
              left: `${r.left}vw`,
              top: '-20px',
              fontSize: '0.8rem',
              color: 'rgba(255, 100, 150, 0.2)',
              zIndex: 1,
              fontFamily: 'Poppins, sans-serif',
            }}
            initial={{ y: -20, opacity: 0.3 }}
            animate={{ y: '110vh', opacity: 0 }}
            transition={{ duration: r.duration, delay: r.delay, ease: 'linear' }}
          >
            {r.text}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Clone "Ja!" Buttons */}
      <AnimatePresence>
        {clones.map(c => (
          <motion.button
            key={c.id}
            className="fixed rounded-full font-semibold cursor-pointer"
            style={{
              left: c.x,
              top: c.y,
              zIndex: 49,
              fontFamily: 'Poppins, sans-serif',
              fontSize: '0.95rem',
              padding: '14px 36px',
              border: 'none',
              background: 'linear-gradient(135deg, #ff3366, #ff6b9d)',
              color: 'white',
              boxShadow: '0 4px 20px rgba(255, 51, 102, 0.3)',
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15 }}
            whileHover={{ scale: 1.12, boxShadow: '0 6px 30px rgba(255, 51, 102, 0.5)' }}
            whileTap={{ scale: 0.95 }}
            onClick={onYes}
          >
            {c.text}
          </motion.button>
        ))}
      </AnimatePresence>

      {/* The No Button — always visible when not hidden */}
      {!hidden && (
        <button
          ref={btnRef}
          style={baseBtnStyle}
          onMouseEnter={handleEvasion}
          onTouchStart={(e) => {
            // On mobile, if evasion triggers, we might want to prevent the click if it moved away!
            // For 'teleport' or 'hard' modes, strictly prevent click logic by evading first.
            handleEvasion(e.touches[0]);

            if (['teleport', 'hard-then-easy', 'dodge', 'zigzag'].includes(stage.evasion)) {
              if (stage.evasion !== 'hard-then-easy' || difficulty === 'hard') {
                // It moved away!
              }
            }
          }}
          onClick={handleClick}
        >
          {btnText}
        </button>
      )}
    </>
  );
}
