export default function TopRepos({ repos }) {
  const maxCommits = Math.max(...repos.map((r) => r.total_commits), 1);

  const langColors = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    Rust: '#dea584', Go: '#00ADD8', Java: '#b07219', CSS: '#563d7c',
    HTML: '#e34c26', Ruby: '#701516', Swift: '#F05138', Kotlin: '#A97BFF',
    'C++': '#f34b7d', C: '#555555', Shell: '#89e051',
  };

  return (
    <div style={styles.wrapper}>
      <h3 style={styles.title}>Top Repositories</h3>
      <div style={styles.list}>
        {repos.length === 0 && (
          <p style={{ color: '#7d8590', textAlign: 'center', padding: 24 }}>
            No repository data yet. Click Sync to load your data.
          </p>
        )}
        {repos.map((repo, i) => (
          <div key={repo.repo_name} style={styles.repoRow}>
            <div style={styles.rank}>{i + 1}</div>
            <div style={styles.repoInfo}>
              <div style={styles.repoName}>{repo.repo_name}</div>
              <div style={styles.progressBar}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${(repo.total_commits / maxCommits) * 100}%`,
                    background: langColors[repo.language] || '#3fb950',
                  }}
                />
              </div>
            </div>
            <div style={styles.rightSection}>
              {repo.language && (
                <span style={{ ...styles.lang, color: langColors[repo.language] || '#7d8590' }}>
                  ● {repo.language}
                </span>
              )}
              <span style={styles.commits}>{repo.total_commits} commits</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  wrapper: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: 24 },
  title: { color: '#e6edf3', fontSize: 16, fontWeight: 600, margin: '0 0 16px' },
  list: { display: 'flex', flexDirection: 'column', gap: 12 },
  repoRow: { display: 'flex', alignItems: 'center', gap: 12 },
  rank: { color: '#7d8590', fontSize: 14, fontWeight: 700, width: 20, textAlign: 'center' },
  repoInfo: { flex: 1 },
  repoName: { color: '#e6edf3', fontSize: 14, fontWeight: 500, marginBottom: 6 },
  progressBar: { height: 4, background: '#21262d', borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2, transition: 'width 0.6s ease' },
  rightSection: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 },
  lang: { fontSize: 12 },
  commits: { color: '#7d8590', fontSize: 12 },
};