const passport = require('passport');
const GitHubStrategy = require('passport-github2').Strategy;
const supabase = require('./supabase');

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
      scope: ['user:email', 'repo', 'read:user'],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const githubId = String(profile.id);
        const username = profile.username;
        const avatarUrl = profile.photos?.[0]?.value || '';
        const email = profile.emails?.[0]?.value || null;

        // Upsert user — insert or update if github_id exists
        const { data: user, error } = await supabase
          .from('users')
          .upsert(
            {
              github_id: githubId,
              username,
              avatar_url: avatarUrl,
              email,
              access_token: accessToken,
            },
            { onConflict: 'github_id', ignoreDuplicates: false }
          )
          .select()
          .single();

        if (error) {
          console.error('Supabase upsert error:', error);
          return done(error, null);
        }

        return done(null, user);
      } catch (err) {
        console.error('Passport strategy error:', err);
        return done(err, null);
      }
    }
  )
);

passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return done(error, null);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;