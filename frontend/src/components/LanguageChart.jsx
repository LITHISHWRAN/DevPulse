export default function LanguageChart({ languages }) {
  const total = languages.reduce((sum, l) => sum + l.count, 0);

  const langColors = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    Rust: '#dea584', Go: '#00ADD8', Java: '#b07219', CSS: '#563d7c',
    HTML: '#e34c26', Ruby: '#701516', Swift: '#F05138', Kotlin: '#A97BFF',
    'C++': '#f34b7d', C: '#555555', Shell: '#89e051',
  };

  const getColor = (name) => langColors[name] || '#7d8590';

  return (
    <div style={styles.wrapper}>
      <h3 style={styles.title}>Languages</h3>

      {/* Stacked bar */}
      <div style={styles.stackedBar}>
        {languages.map((lang) => (
          <div
            key={lang.name}
            style={{
              ...styles.barSegment,
              width: `${(lang.count / total) * 100}%`,
              background: getColor(lang.name),
            }}
            title={`${lang.name}: ${Math.round((lang.count / total) * 100)}%`}
          />
        ))}
      </div>

      {/* Legend */}
      <div style={styles.legend}>
        {languages.map((lang) => (
          <div key={lang.name} style={styles.legendItem}>
            <div style={{ ...styles.dot, background: getColor(lang.name) }} />
            <span style={styles.langName}>{lang.name}</span>
            <span style={styles.pct}>{Math.round((lang.count / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  wrapper: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: 24 },
  title: { color: '#e6edf3', fontSize: 16, fontWeight: 600, margin: '0 0 16px' },
  stackedBar: {
    display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden',
    background: '#21262d', marginBottom: 16,
  },
  barSegment: { height: '100%', transition: 'width 0.4s ease' },
  legend: { display: 'flex', flexDirection: 'column', gap: 8 },
  legendItem: { display: 'flex', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  langName: { color: '#e6edf3', fontSize: 13, flex: 1 },
  pct: { color: '#7d8590', fontSize: 13 },
};