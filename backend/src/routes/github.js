const express = require('express');
const router = express.Router();
const axios = require('axios');
const supabase = require('../config/supabase');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth to all routes in this file
router.use(authMiddleware);

// Helper: GitHub API request
const githubAPI = (accessToken) =>
  axios.create({
    baseURL: 'https://api.github.com',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github.v3+json',
    },
  });

// Helper: Check if sync needed (6-hour cache)
const needsSync = (lastSyncedAt) => {
  if (!lastSyncedAt) return true;
  const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
  return new Date(lastSyncedAt) < sixHoursAgo;
};

// Sync repos and commit data from GitHub
router.post('/sync', async (req, res) => {
  const { user } = req;

  try {
    if (!needsSync(user.last_synced_at)) {
      return res.json({ message: 'Data is fresh, no sync needed', synced: false });
    }

    const gh = githubAPI(user.access_token);

    // Fetch all repos with pagination
    let repos = [];
    let page = 1;
    while (true) {
      const { data } = await gh.get(`/user/repos?per_page=100&page=${page}&sort=pushed&type=owner`);
      if (data.length === 0) break;
      repos = [...repos, ...data];
      if (data.length < 100) break;
      page++;
    }

    // Process each repo
    for (const repo of repos) {
      // Upsert repo
      const { data: repoRow, error: repoError } = await supabase
        .from('repositories')
        .upsert(
          {
            user_id: user.id,
            github_repo_id: String(repo.id),
            repo_name: repo.name,
            full_name: repo.full_name,
            language: repo.language,
            stars: repo.stargazers_count,
            last_commit_at: repo.pushed_at,
            last_synced_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,github_repo_id' }
        )
        .select()
        .single();

      if (repoError) {
        console.error(`Repo upsert error for ${repo.name}:`, repoError);
        continue;
      }

      // Fetch commit activity for past 52 weeks
      try {
        const { data: activity } = await gh.get(
          `/repos/${repo.full_name}/stats/participation`
        );

        if (!activity?.owner) continue;

        // participation gives weekly totals for last 52 weeks
        const weeksAgo = activity.owner.length; // 52
        const today = new Date();

        for (let i = 0; i < weeksAgo; i++) {
          const commitCount = activity.owner[i];
          if (commitCount === 0) continue;

          // Calculate the date of this week's Sunday
          const weekDate = new Date(today);
          weekDate.setDate(today.getDate() - (weeksAgo - i) * 7);
          const dateStr = weekDate.toISOString().split('T')[0];

          await supabase.from('commit_logs').upsert(
            {
              user_id: user.id,
              repo_id: repoRow.id,
              commit_count: commitCount,
              committed_date: dateStr,
            },
            { onConflict: 'user_id,repo_id,committed_date' }
          );
        }
      } catch (statErr) {
        // GitHub returns 202 when stats are being computed — skip and retry later
        if (statErr.response?.status !== 202) {
          console.error(`Stats error for ${repo.name}:`, statErr.message);
        }
      }
    }

    // Compute and store weekly stats
    await computeWeeklyStats(user.id);

    // Update last_synced_at
    await supabase
      .from('users')
      .update({ last_synced_at: new Date().toISOString() })
      .eq('id', user.id);

    res.json({ message: 'Sync complete', repoCount: repos.length, synced: true });
  } catch (err) {
    console.error('Sync error:', err.message);
    res.status(500).json({ error: 'Failed to sync GitHub data' });
  }
});

// Compute weekly stats from commit_logs
async function computeWeeklyStats(userId) {
  const { data: logs } = await supabase
    .from('commit_logs')
    .select('committed_date, commit_count, repo_id')
    .eq('user_id', userId)
    .order('committed_date', { ascending: true });

  if (!logs || logs.length === 0) return;

  // Get language for each repo
  const { data: repos } = await supabase
    .from('repositories')
    .select('id, language')
    .eq('user_id', userId);

  const repoLanguageMap = {};
  if (repos) {
    repos.forEach((r) => { repoLanguageMap[r.id] = r.language; });
  }

  // Group by week
  const weekMap = {};
  logs.forEach((log) => {
    const date = new Date(log.committed_date);
    // Get Monday of that week
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    const weekKey = monday.toISOString().split('T')[0];

    if (!weekMap[weekKey]) {
      weekMap[weekKey] = { totalCommits: 0, activeDays: new Set(), langCounts: {} };
    }

    weekMap[weekKey].totalCommits += log.commit_count;
    weekMap[weekKey].activeDays.add(log.committed_date);

    const lang = repoLanguageMap[log.repo_id];
    if (lang) {
      weekMap[weekKey].langCounts[lang] = (weekMap[weekKey].langCounts[lang] || 0) + log.commit_count;
    }
  });

  // Upsert weekly stats
  for (const [weekStart, stats] of Object.entries(weekMap)) {
    const topLanguage = Object.keys(stats.langCounts).sort(
      (a, b) => stats.langCounts[b] - stats.langCounts[a]
    )[0] || null;

    await supabase.from('weekly_stats').upsert(
      {
        user_id: userId,
        week_start: weekStart,
        total_commits: stats.totalCommits,
        top_language: topLanguage,
        active_days: stats.activeDays.size,
      },
      { onConflict: 'user_id,week_start' }
    );
  }
}

// Get dashboard data
router.get('/dashboard', async (req, res) => {
  const { user } = req;

  try {
    // Commit heatmap data — last 365 days
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const { data: commitLogs, error: logsError } = await supabase
      .from('commit_logs')
      .select('committed_date, commit_count')
      .eq('user_id', user.id)
      .gte('committed_date', oneYearAgo.toISOString().split('T')[0])
      .order('committed_date', { ascending: true });

    if (logsError) throw logsError;

    // Aggregate commits per day across all repos
    const dailyMap = {};
    commitLogs.forEach((log) => {
      dailyMap[log.committed_date] = (dailyMap[log.committed_date] || 0) + log.commit_count;
    });

    // Top 5 repos by total commits
    const { data: topRepos, error: repoError } = await supabase
      .from('repositories')
      .select('repo_name, language, stars, last_commit_at')
      .eq('user_id', user.id)
      .order('stars', { ascending: false })
      .limit(10);

    if (repoError) throw repoError;

    // Get commit totals per repo
    const { data: repoCommits } = await supabase
      .from('commit_logs')
      .select('repo_id, commit_count')
      .eq('user_id', user.id);

    const repoTotals = {};
    if (repoCommits) {
      repoCommits.forEach((r) => {
        repoTotals[r.repo_id] = (repoTotals[r.repo_id] || 0) + r.commit_count;
      });
    }

    // Get repos with their IDs
    const { data: reposWithId } = await supabase
      .from('repositories')
      .select('id, repo_name, language, stars')
      .eq('user_id', user.id);

    const reposWithCommits = reposWithId
      ? reposWithId
          .map((r) => ({ ...r, total_commits: repoTotals[r.id] || 0 }))
          .sort((a, b) => b.total_commits - a.total_commits)
          .slice(0, 5)
      : [];

    // Language breakdown
    const langMap = {};
    if (reposWithId) {
      reposWithId.forEach((r) => {
        if (r.language) {
          langMap[r.language] = (langMap[r.language] || 0) + (repoTotals[r.id] || 0);
        }
      });
    }

    const languages = Object.entries(langMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    // Weekly stats — last 8 weeks
    const { data: weeklyStats } = await supabase
      .from('weekly_stats')
      .select('*')
      .eq('user_id', user.id)
      .order('week_start', { ascending: false })
      .limit(8);

    // Streak calculation
    const sortedDays = Object.keys(dailyMap).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    const todayStr = new Date().toISOString().split('T')[0];

    for (let i = sortedDays.length - 1; i >= 0; i--) {
      const dayCommits = dailyMap[sortedDays[i]];
      if (dayCommits > 0) {
        tempStreak++;
        if (i === sortedDays.length - 1 || sortedDays[i + 1] === getNextDay(sortedDays[i])) {
          currentStreak = tempStreak;
        }
      } else {
        tempStreak = 0;
      }
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    res.json({
      heatmap: dailyMap,
      topRepos: reposWithCommits,
      languages,
      weeklyStats: weeklyStats || [],
      streaks: { current: currentStreak, longest: longestStreak },
      totalCommitsThisYear: Object.values(dailyMap).reduce((a, b) => a + b, 0),
    });
  } catch (err) {
    console.error('Dashboard error:', err.message);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

function getNextDay(dateStr) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

module.exports = router;