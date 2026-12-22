/* Supabase browser client for VentureX. These are public browser settings. */
(function (root) {
  const URL = 'https://yjyvcqeunpdirewwmkek.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_8LxcFKMNLADV0KZy4GEPzA_e6TH27Aa';
  const SAVE_KEY = 'venturex.save.v1';
  const client = root.supabase?.createClient(URL, PUBLISHABLE_KEY);
  let user = null;
  let cloudSave = null;
  let cloudReady = false;
  let writes = Promise.resolve();

  function readLocalSave() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      return data?.state?.v === 1 ? data : null;
    } catch (_) { return null; }
  }

  function writeLocalSave(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (_) { /* storage may be unavailable */ }
  }

  function queueWrite(task) {
    writes = writes.catch(() => {}).then(task);
    return writes;
  }

  async function initialize() {
    if (!client) return { user: null, save: null, error: new Error('Supabase library did not load.') };
    try {
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      user = session?.user || null;
      if (!user) { cloudReady = true; return { user, save: null }; }

      const { data, error } = await client.from('game_saves')
        .select('save_data').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      cloudReady = true;
      if (data?.save_data?.state?.v === 1) {
        cloudSave = data.save_data;
        writeLocalSave(cloudSave);
      } else {
        const localSave = readLocalSave();
        if (localSave && root.confirm('A save from this browser was found. Upload it to your Google account so you can continue on other devices?')) {
          await save(localSave);
        }
      }
      return { user, save: cloudSave };
    } catch (error) {
      cloudReady = false;
      console.error('Could not load VentureX cloud save:', error);
      return { user, save: null, error };
    }
  }

  async function signIn() {
    if (!client) throw new Error('Supabase could not load. Check your internet connection and reload the page.');
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: root.location.origin }
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
    user = null;
    cloudSave = null;
  }

  function save(data) {
    cloudSave = data;
    if (!client || !user || !cloudReady || !data?.state) return Promise.resolve();
    const ownerId = user.id;
    return queueWrite(async () => {
      const { error } = await client.from('game_saves').upsert({
        user_id: ownerId,
        save_data: data,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
      if (error) throw error;
    });
  }

  function clearSave() {
    cloudSave = null;
    if (!client || !user || !cloudReady) return Promise.resolve();
    const ownerId = user.id;
    return queueWrite(async () => {
      const { error } = await client.from('game_saves').delete().eq('user_id', ownerId);
      if (error) throw error;
    });
  }

  root.VentureXCloud = {
    initialize,
    signIn,
    signOut,
    save,
    clearSave,
    get user() { return user; },
    get ready() { return cloudReady; },
    get saveData() { return cloudSave; }
  };
})(window);
