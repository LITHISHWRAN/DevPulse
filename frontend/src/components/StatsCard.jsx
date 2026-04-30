export default function StatsCard({ icon, label, value, sub }) {
  return (
    <div style={styles.card}>
      <div style={styles.icon}>{icon}</div>
      <div style={styles.value}>{value}</div>
      <div style={styles.label}>{label}</div>
      {sub && <div style={styles.sub}>{sub}</div>}
    </div>
  );
}

const styles = {
  card: {
    background: '#161b22', border: '1px solid #30363d', borderRadius: 12,
    padding: '24px 20px', textAlign: 'center', flex: 1, minWidth: 140,
  },
  icon: { fontSize: 28, marginBottom: 8 },
  value: { color: '#e6edf3', fontSize: 32, fontWeight: 700, lineHeight: 1 },
  label: { color: '#7d8590', fontSize: 13, marginTop: 4 },
  sub: { color: '#3fb950', fontSize: 12, marginTop: 4 },
};