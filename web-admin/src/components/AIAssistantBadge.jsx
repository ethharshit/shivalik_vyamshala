import { useState } from 'react';

/**
 * Floating "AI Gym Assistant — Coming Soon" badge.
 * Detailed muscular character doing dumbbell curls with rich animations.
 */
export default function AIAssistantBadge({ bottomOffset = 24 }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);

  return (
    <>
      <style>{`
        @keyframes aiCurl {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-90deg); }
        }
        @keyframes aiBicep {
          0%, 100% { transform: scale(1, 1); }
          50% { transform: scale(1.15, 1.2); }
        }
        @keyframes aiBreath {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.04); }
        }
        @keyframes aiBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        @keyframes aiSweat1 {
          0% { transform: translate(0,0); opacity: 0; }
          30% { opacity: 0.9; }
          100% { transform: translate(-3px, 12px); opacity: 0; }
        }
        @keyframes aiSweat2 {
          0% { transform: translate(0,0); opacity: 0; }
          30% { opacity: 0.9; }
          100% { transform: translate(2px, 14px); opacity: 0; }
        }
        @keyframes aiBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          95% { transform: scaleY(0.1); }
        }
        @keyframes aiPulseRing {
          0% { transform: scale(0.95); opacity: 0.7; }
          70% { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1.5); opacity: 0; }
        }
        @keyframes aiGlow {
          0%, 100% { box-shadow: 0 8px 24px rgba(34,168,69,0.5), 0 0 0 0 rgba(34,168,69,0.4); }
          50% { box-shadow: 0 8px 32px rgba(34,168,69,0.7), 0 0 0 12px rgba(34,168,69,0); }
        }
        @keyframes aiSparkle {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes aiSlideIn {
          from { transform: translateY(20px) scale(0.9); opacity: 0; }
          to { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes aiBobble {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          25% { transform: translateY(-1px) rotate(-1deg); }
          75% { transform: translateY(-1px) rotate(1deg); }
        }
        .ai-char       { animation: aiBob 1.2s ease-in-out infinite; transform-origin: center bottom; }
        .ai-body       { animation: aiBreath 2.4s ease-in-out infinite; transform-origin: 50px 60px; }
        .ai-arm        { animation: aiCurl 1.2s ease-in-out infinite; transform-origin: 67px 40px; }
        .ai-bicep      { animation: aiBicep 1.2s ease-in-out infinite; transform-origin: 65px 45px; }
        .ai-eye-l      { animation: aiBlink 4s ease-in-out infinite; transform-origin: 46px 20px; }
        .ai-eye-r      { animation: aiBlink 4s ease-in-out infinite; transform-origin: 54px 20px; }
        .ai-sweat-1    { animation: aiSweat1 1.8s ease-in infinite; }
        .ai-sweat-2    { animation: aiSweat2 1.8s ease-in 0.6s infinite; }
        .ai-pulse      { animation: aiPulseRing 2s ease-out infinite; transform-origin: center; }
        .ai-pulse-2    { animation: aiPulseRing 2s ease-out 1s infinite; transform-origin: center; }
        .ai-tip        { animation: aiSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
        .ai-button     { animation: aiGlow 2.5s ease-in-out infinite; }
        .ai-bobble     { animation: aiBobble 4s ease-in-out infinite; }
        .ai-spark      { animation: aiSparkle 2s ease-in-out infinite; }
        .ai-spark-2    { animation: aiSparkle 2s ease-in-out 0.7s infinite; }
        .ai-spark-3    { animation: aiSparkle 2s ease-in-out 1.3s infinite; }
      `}</style>

      <div
        style={{
          position: 'fixed',
          bottom: bottomOffset,
          right: 24,
          zIndex: 999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 12,
          pointerEvents: 'none',
        }}
      >
        {/* Tooltip */}
        {expanded && (
          <div
            className="ai-tip"
            style={{
              pointerEvents: 'auto',
              background: 'linear-gradient(135deg, rgba(19,19,19,0.98), rgba(26,26,26,0.98))',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(34,168,69,0.5)',
              borderRadius: 18,
              padding: '18px 18px 16px',
              maxWidth: 280,
              boxShadow: '0 16px 48px rgba(0,0,0,0.6), 0 0 32px rgba(34,168,69,0.4)',
              color: '#fff',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{
              position: 'absolute', top: -10, right: -10,
              width: 80, height: 80,
              background: 'radial-gradient(circle, rgba(34,168,69,0.25), transparent 70%)',
              pointerEvents: 'none',
            }} />
            <div style={{
              fontSize: 10,
              color: '#FFD700',
              textTransform: 'uppercase',
              letterSpacing: 2,
              fontWeight: 800,
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#FFD700', boxShadow: '0 0 8px #FFD700' }} />
              COMING SOON
            </div>
            <div style={{
              fontSize: 16, fontWeight: 800, lineHeight: 1.25, marginBottom: 8,
              background: 'linear-gradient(135deg, #FFFFFF, #2DD55B)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              Your Personal AI Gym Coach
            </div>
            <div style={{ fontSize: 12.5, color: '#B8B8B8', lineHeight: 1.55 }}>
              Smart workout plans, real-time form checks, diet
              suggestions & 24/7 motivation chat — all powered by AI 🤖
            </div>
            <div style={{
              marginTop: 12,
              display: 'flex',
              gap: 6,
              flexWrap: 'wrap',
            }}>
              {['Workout Plans', 'Diet Coach', 'Form Check', 'Chat'].map(tag => (
                <span key={tag} style={{
                  fontSize: 10,
                  color: '#2DD55B',
                  background: 'rgba(34,168,69,0.15)',
                  border: '1px solid rgba(34,168,69,0.3)',
                  padding: '3px 8px',
                  borderRadius: 8,
                  fontWeight: 700,
                  letterSpacing: 0.3,
                }}>{tag}</span>
              ))}
            </div>
            <button
              onClick={() => setExpanded(false)}
              style={{
                marginTop: 14,
                width: '100%',
                background: 'linear-gradient(135deg, rgba(34,168,69,0.15), rgba(34,168,69,0.05))',
                border: '1px solid rgba(34,168,69,0.4)',
                color: '#2DD55B',
                padding: '8px 12px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                fontFamily: 'inherit',
                letterSpacing: 0.5,
                transition: 'all 0.15s',
              }}
              onMouseEnter={e => e.target.style.background = 'rgba(34,168,69,0.25)'}
              onMouseLeave={e => e.target.style.background = 'linear-gradient(135deg, rgba(34,168,69,0.15), rgba(34,168,69,0.05))'}
            >
              Excited! 🔥
            </button>
          </div>
        )}

        {/* The badge button */}
        <button
          className="ai-button"
          onClick={() => setExpanded(v => !v)}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          aria-label="AI Gym Assistant — Coming Soon"
          style={{
            pointerEvents: 'auto',
            position: 'relative',
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 30% 30%, #2DD55B, #168B33 70%, #0E5722)',
            border: '2px solid rgba(255,255,255,0.25)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 0,
            transform: hovered ? 'scale(1.08)' : 'scale(1)',
            transition: 'transform 0.2s',
          }}
        >
          {/* Pulse rings */}
          <span className="ai-pulse" style={{
            position: 'absolute', inset: -2, borderRadius: '50%',
            border: '2px solid #22A845', pointerEvents: 'none',
          }} />
          <span className="ai-pulse-2" style={{
            position: 'absolute', inset: -2, borderRadius: '50%',
            border: '2px solid #FFD700', pointerEvents: 'none', opacity: 0.5,
          }} />

          {/* The character */}
          <span className="ai-char" style={{ display: 'block', position: 'relative' }}>
            <svg viewBox="0 0 100 100" width="54" height="54" style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
              <defs>
                <linearGradient id="aiSkin" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFE0B2" />
                  <stop offset="100%" stopColor="#FFB870" />
                </linearGradient>
                <linearGradient id="aiShirt" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#E0E0E0" />
                </linearGradient>
                <linearGradient id="aiDumb" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFD700" />
                  <stop offset="50%" stopColor="#FFA500" />
                  <stop offset="100%" stopColor="#FF6B00" />
                </linearGradient>
                <radialGradient id="aiCheek" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FF6B6B" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#FF6B6B" stopOpacity="0" />
                </radialGradient>
              </defs>

              <g className="ai-body">
                {/* Hair (spiky muscular bro vibe) */}
                <path d="M 41 17 L 42 12 L 45 16 L 47 11 L 50 15 L 53 11 L 55 16 L 58 12 L 59 17 Z"
                      fill="#3D2817" />

                {/* Head with skin gradient */}
                <circle cx="50" cy="22" r="9" fill="url(#aiSkin)" />

                {/* Cheeks (rosy from workout) */}
                <circle cx="44" cy="24" r="2.5" fill="url(#aiCheek)" />
                <circle cx="56" cy="24" r="2.5" fill="url(#aiCheek)" />

                {/* Eyes */}
                <g className="ai-eye-l">
                  <circle cx="46" cy="20" r="1.6" fill="#1a1a1a" />
                  <circle cx="46.5" cy="19.5" r="0.5" fill="white" />
                </g>
                <g className="ai-eye-r">
                  <circle cx="54" cy="20" r="1.6" fill="#1a1a1a" />
                  <circle cx="54.5" cy="19.5" r="0.5" fill="white" />
                </g>

                {/* Eyebrows (determined look) */}
                <path d="M 43 16 L 48 17" stroke="#3D2817" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M 52 17 L 57 16" stroke="#3D2817" strokeWidth="1.2" strokeLinecap="round" />

                {/* Confident smirk */}
                <path d="M 46 25 Q 50 28 54 25" fill="none" stroke="#3D2817" strokeWidth="1.4" strokeLinecap="round" />

                {/* Headband */}
                <rect x="40" y="14" width="20" height="3" rx="1.5" fill="#FF4757" />
                <rect x="48" y="14" width="4" height="3" fill="#FFD700" />

                {/* Tank top torso (V-shape muscular) */}
                <path
                  d="M 38 32 Q 36 35 36 40 L 36 56 Q 36 63 41 65 L 45 66 Q 50 67 55 66 L 59 65 Q 64 63 64 56 L 64 40 Q 64 35 62 32 Z"
                  fill="url(#aiShirt)"
                  stroke="rgba(0,0,0,0.08)" strokeWidth="0.5"
                />

                {/* Tank top straps */}
                <path d="M 41 32 L 43 36 L 43 28 Z" fill="url(#aiShirt)" />
                <path d="M 59 32 L 57 36 L 57 28 Z" fill="url(#aiShirt)" />

                {/* Chest definition (subtle pec lines) */}
                <path d="M 43 38 Q 50 41 57 38" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="0.8" strokeLinecap="round"/>
                <line x1="50" y1="40" x2="50" y2="55" stroke="rgba(0,0,0,0.08)" strokeWidth="0.6" />

                {/* Six-pack abs hint */}
                <line x1="46" y1="48" x2="54" y2="48" stroke="rgba(0,0,0,0.08)" strokeWidth="0.5" />
                <line x1="46" y1="54" x2="54" y2="54" stroke="rgba(0,0,0,0.08)" strokeWidth="0.5" />

                {/* Logo "SV" tiny on shirt */}
                <text x="50" y="52" textAnchor="middle" fontSize="6" fontWeight="900"
                      fill="rgba(34,168,69,0.6)" fontFamily="Poppins, sans-serif">SV</text>

                {/* Static left arm with bicep flex */}
                <g>
                  {/* Bicep bulge */}
                  <ellipse cx="35" cy="40" rx="4.5" ry="6" fill="url(#aiSkin)" />
                  {/* Forearm */}
                  <rect x="32" y="44" width="6" height="14" rx="3" fill="url(#aiSkin)" />
                  {/* Hand fist */}
                  <circle cx="35" cy="60" r="3" fill="url(#aiSkin)" />
                </g>

                {/* Legs (with shorts) */}
                <rect x="40" y="65" width="9" height="8" fill="#1a1a1a" rx="1" />
                <rect x="51" y="65" width="9" height="8" fill="#1a1a1a" rx="1" />

                {/* Thighs/legs */}
                <rect x="41" y="72" width="7" height="14" rx="2" fill="url(#aiSkin)" />
                <rect x="52" y="72" width="7" height="14" rx="2" fill="url(#aiSkin)" />

                {/* Sneakers */}
                <ellipse cx="44.5" cy="88" rx="4.5" ry="2.5" fill="#22A845" />
                <ellipse cx="55.5" cy="88" rx="4.5" ry="2.5" fill="#22A845" />
                <line x1="40" y1="87" x2="49" y2="87" stroke="white" strokeWidth="0.5" />
                <line x1="51" y1="87" x2="60" y2="87" stroke="white" strokeWidth="0.5" />
              </g>

              {/* Right arm curling — animated */}
              <g className="ai-arm">
                {/* Bicep (animated bulge) */}
                <g className="ai-bicep">
                  <ellipse cx="65" cy="40" rx="5" ry="6.5" fill="url(#aiSkin)" />
                  {/* Bicep highlight (shows muscle) */}
                  <ellipse cx="63.5" cy="38" rx="1.5" ry="3" fill="rgba(255,255,255,0.3)" />
                  {/* Vein detail */}
                  <path d="M 64 36 Q 65 39 64 43" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="0.4" />
                </g>
                {/* Forearm */}
                <rect x="62" y="44" width="6" height="14" rx="3" fill="url(#aiSkin)" />
                {/* Hand */}
                <circle cx="65" cy="60" r="3" fill="url(#aiSkin)" />

                {/* The DUMBBELL (gold gradient, weighted look) */}
                <g style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}>
                  {/* Center bar */}
                  <rect x="60" y="58" width="10" height="3" rx="1" fill="#1a1a1a" />
                  {/* Inner plates */}
                  <rect x="56" y="55" width="3" height="9" rx="0.5" fill="url(#aiDumb)" />
                  <rect x="71" y="55" width="3" height="9" rx="0.5" fill="url(#aiDumb)" />
                  {/* Outer plates (bigger) */}
                  <rect x="52" y="52" width="4" height="15" rx="1" fill="url(#aiDumb)" />
                  <rect x="74" y="52" width="4" height="15" rx="1" fill="url(#aiDumb)" />
                  {/* Highlight on plates */}
                  <rect x="52.5" y="53" width="1" height="13" fill="rgba(255,255,255,0.4)" rx="0.5" />
                  <rect x="74.5" y="53" width="1" height="13" fill="rgba(255,255,255,0.4)" rx="0.5" />
                </g>
              </g>

              {/* Sweat drops dropping from forehead */}
              <circle className="ai-sweat-1" cx="40" cy="20" r="1.2" fill="#3DB7FF" />
              <circle className="ai-sweat-2" cx="60" cy="22" r="1" fill="#3DB7FF" />

              {/* AI sparkles around */}
              <g>
                <path className="ai-spark" d="M 82 12 L 84 16 L 88 18 L 84 20 L 82 24 L 80 20 L 76 18 L 80 16 Z" fill="#FFD700" />
                <path className="ai-spark-2" d="M 12 28 L 13 30 L 16 31 L 13 32 L 12 35 L 11 32 L 8 31 L 11 30 Z" fill="#FFD700" />
                <circle className="ai-spark-3" cx="86" cy="50" r="1.5" fill="#2DD55B" />
              </g>
            </svg>
          </span>

          {/* AI tag */}
          <span style={{
            position: 'absolute',
            top: -6,
            right: -6,
            background: 'linear-gradient(135deg, #FFD700, #FFA500)',
            color: '#1a1a1a',
            fontSize: 9,
            fontWeight: 900,
            padding: '3px 7px',
            borderRadius: 10,
            letterSpacing: 0.8,
            boxShadow: '0 4px 8px rgba(0,0,0,0.4), 0 0 12px rgba(255,215,0,0.6)',
            border: '1.5px solid rgba(255,255,255,0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}>
            ✨ AI
          </span>

          {/* "Coming Soon" mini badge below */}
          {!expanded && (
            <span className="ai-bobble" style={{
              position: 'absolute',
              bottom: -28,
              background: 'rgba(0,0,0,0.85)',
              color: '#FFD700',
              fontSize: 8.5,
              fontWeight: 900,
              padding: '3px 8px',
              borderRadius: 10,
              letterSpacing: 1,
              whiteSpace: 'nowrap',
              border: '1px solid rgba(255,215,0,0.4)',
              boxShadow: '0 4px 8px rgba(0,0,0,0.4)',
              pointerEvents: 'none',
            }}>
              SOON 🔥
            </span>
          )}
        </button>
      </div>
    </>
  );
}
