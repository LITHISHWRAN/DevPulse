import { useNavigate } from 'react-router-dom';
import client from '../api/client';

export default function Navbar({ user }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await client.post('/auth/logout');
    navigate('/');
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.brand}>⚡ DevPulse</div>
      <div style={styles.userSection}>
        {user && (
          <>
            <img src={user.avatar_url} alt={user.username} style={styles.avatar} />
            <span style={styles.username}>@{user.username}</span>
            <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 32px', height: 60, background: '#161b22',
    borderBottom: '1px solid #30363d', position: 'sticky', top: 0, zIndex: 100,
  },
  brand: { color: '#e6edf3', fontWeight: 700, fontSize: 20 },
  userSection: { display: 'flex', alignItems: 'center', gap: 12 },
  avatar: { width: 32, height: 32, borderRadius: '50%', border: '2px solid #30363d' },
  username: { color: '#7d8590', fontSize: 14 },
  logoutBtn: {
    padding: '6px 14px', background: 'transparent', color: '#7d8590',
    border: '1px solid #30363d', borderRadius: 6, cursor: 'pointer', fontSize: 13,
  },
};