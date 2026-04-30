import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { leaderboard } from '../services/api';

export default function Leaderboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    leaderboard().then(r => setBoard(r.data.leaderboard || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const myRank = board.findIndex(m => m.id === user?.id) + 1 || null;
  const top = board[0];

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>🏆 Top Performers</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : board.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">🏆</span>
          <h3>Leaderboard not available</h3>
        </div>
      ) : (
        <>
          <div className="page-hero hero-purple">
            <span className="hero-watermark">🏆</span>
            <div className="hero-label">{myRank ? 'Your Rank' : 'Top Streak'}</div>
            <div className="hero-number">
              {myRank ? `#${myRank}` : `${top?.current_streak || 0}`}
              {!myRank && <span className="hero-unit">days</span>}
            </div>
            <div className="hero-subtitle">
              {myRank
                ? (myRank <= 3 ? 'You\'re crushing it! 🔥' : 'Keep climbing the ranks!')
                : `${top?.name} leads the way`}
            </div>
            {myRank && myRank > 1 && (
              <div className="hero-pill">
                {board[myRank - 2].current_streak - (board[myRank - 1]?.current_streak || 0)} days behind #{myRank - 1}
              </div>
            )}
          </div>

          <div className="section-header">
            <h3>Branch Rankings</h3>
          </div>

          {board.map((m, i) => {
            const pos = i + 1;
            const isMe = m.id === user?.id;
            const posClass = pos === 1 ? 'gold' : pos === 2 ? 'silver' : pos === 3 ? 'bronze' : '';
            return (
              <div key={m.id} className={`rank-item ${isMe ? 'is-me' : ''}`}>
                <div className={`position ${posClass}`}>
                  {pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `#${pos}`}
                </div>
                <div className="info">
                  <div className="name">{isMe ? 'You 💪' : m.name}</div>
                  <div className="branch">{m.branch_code}</div>
                </div>
                <div className="streak-display">
                  <div className="num">🔥 {m.current_streak}</div>
                  <div className="lab">days</div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
