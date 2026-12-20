export function createAuthMiddleware(supabase) {
  return async function auth(req, res, next) {
    try {
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) return res.status(401).json({ error: 'Authentication required' });
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return res.status(401).json({ error: 'Invalid or expired session' });
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id,full_name,email,role,seller_status,permissions')
        .eq('id', user.id)
        .maybeSingle();
      if (profileError || !profile) return res.status(403).json({ error: 'Profile not found' });
      req.user = user;
      req.profile = profile;
      next();
    } catch {
      res.status(500).json({ error: 'Authentication failed' });
    }
  };
}

export function createOptionalAuthMiddleware(supabase) {
  return async function optionalAuth(req, res, next) {
    const authorization = req.headers.authorization || '';
    if (!authorization) return next();
    const token = authorization.replace(/^Bearer\s+/i, '');
    if (!token) return next();
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return res.status(401).json({ error: 'Invalid or expired session' });
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Authentication failed' });
    }
  };
}

export function roles(...allowed) {
  return (req, res, next) => allowed.includes(req.profile.role)
    ? next()
    : res.status(403).json({ error: 'Insufficient role permissions' });
}

export function permission(requiredPermission) {
  return (req, res, next) => {
    if (req.profile.role === 'admin') return next();
    if (req.profile.role === 'sub_admin' && (req.profile.permissions || []).includes(requiredPermission)) return next();
    return res.status(403).json({ error: `Missing ${requiredPermission} permission` });
  };
}
