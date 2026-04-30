import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import Navbar from '../components/Navbar';
import Heatmap from '../components/Heatmap';
import TopRepos from '../components/TopRepos';
import LanguageChart from '../components/LanguageChart';
import StatsCard from '../components/StatsCard';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const { data: me } = await client.get('/auth/me');
        setUser(me);
        await loadDashboard();
      } catch {
        navigate('/');
      }
    };
    init();
  }, []);

  const loadDashboard = async () => {
    try {
      const { data } = await client.get('/github/dashboard');
      setDashData(data);
    } catch (err) {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg('');
    try {
      const { data } = await client.post('/github/sync');
      setSyncMsg(data.synced ? `✅ Synced ${data.repoCount} repos!` : '✅ Data is up to date.');
      await loadDashboard();
    } catch {
      setSyncMsg('❌ Sync failed. Please try again.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <div style={styles.loading}>Loading your data...</div>;
  if (error) return <div style={styles.loading}>{error}</div>;

  const { heatmap, topRepos, languages, streaks, totalCommitsThisYear } = dashData || {};

  return (
    <div style={styles.page}>
      <Navbar user={user} />

      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.h1}>Welcome back, {user?.username} 👋</h1>
            <p style={styles.sub}>Here's your coding activity at a glance.</p>
          </div>
          <div style={styles.syncArea}>
            <button onClick={handleSync} disabled={syncing} style={styles.syncBtn}>
              {syncing ? 'Syncing...' : '🔄 Sync GitHub'}
            </button>
            {syncMsg && <span style={styles.syncMsg}>{syncMsg}</span>}
          </div>
        </div>

        {/* Stats row */}
        <div style={styles.statsRow}>
          <StatsCard icon="🔥" label="Current Streak" value={`${streaks?.current || 0}d`} sub="Keep it up!" />
          <StatsCard icon="⭐" label="Longest Streak" value={`${streaks?.longest || 0}d`} />
          <StatsCard icon="📦" label="Commits This Year" value={totalCommitsThisYear || 0} />
          <StatsCard icon="🌐" label="Languages Used" value={languages?.length || 0} />
        </div>

        {/* Heatmap */}
        <Heatmap data={heatmap || {}} />

        {/* Bottom grid */}
        <div style={styles.grid}>
          <TopRepos repos={topRepos || []} />
          <LanguageChart languages={languages || []} />
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: '#0d1117', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  container: { maxWidth: 1100, margin: '0 auto', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 24 },
  loading: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7d8590', background: '#0d1117', fontSize: 16 },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 },
  h1: { color: '#e6edf3', fontSize: 26, fontWeight: 700, margin: 0 },
  sub: { color: '#7d8590', fontSize: 14, margin: '4px 0 0' },
  syncArea: { display: 'flex', alignItems: 'center', gap: 12 },
  syncBtn: {
    padding: '10px 20px', background: '#238636', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600,
    cursor: 'pointer', opacity: 1,
  },
  syncMsg: { color: '#7d8590', fontSize: 13 },
  statsRow: { display: 'flex', gap: 16, flexWrap: 'wrap' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24 },
};