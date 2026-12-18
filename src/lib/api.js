import { supabase, supabaseConfigured } from "@/lib/supabaseClient";

function requireSupabase() {
  if (!supabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local."
    );
  }
  return supabase;
}

async function getUser() {
  const sb = requireSupabase();
  const { data, error } = await sb.auth.getUser();
  if (error) throw error;
  return data.user;
}

function optionalSupabase() {
  return supabaseConfigured && supabase ? supabase : null;
}

async function optionalUser(sb) {
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

function publicUrl(bucket, path) {
  if (!path) return "";
  const sb = requireSupabase();
  const { data } = sb.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

async function uploadToBucket(bucket, path, file, contentType) {
  const sb = requireSupabase();
  const { error } = await sb.storage.from(bucket).upload(path, file, {
    upsert: true,
    contentType: contentType || file.type || "application/octet-stream",
  });
  if (error) throw error;
  return publicUrl(bucket, path);
}

function mapBook(row) {
  if (!row) return row;
  return {
    ...row,
    cover_url: row.cover_url || (row.cover_path ? publicUrl("covers", row.cover_path) : ""),
    text_url: row.text_url || (row.text_path ? publicUrl("books", row.text_path) : ""),
    file_url: row.file_url || (row.file_path ? publicUrl("books", row.file_path) : ""),
  };
}

function mapSavedVoice(row) {
  if (!row) return row;
  const id = row.voice_id;
  return {
    id,
    voiceId: id,
    name: row.name || "",
    label: row.label || row.name || `Voice ${String(id).slice(0, 8)}`,
    persona: row.persona || "",
    personaDescription: row.persona_description || row.description || "",
    accent: row.accent || "",
    description: row.description || "",
    lastUsedAt: row.last_used_at || row.created_at || "",
    createdAt: row.created_at || "",
  };
}

export const api = {
  auth: {
    async getSession() {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.getSession();
      if (error) throw error;
      return data.session;
    },
    async getUser() {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.getUser();
      if (error) return null;
      return data.user;
    },
    async signInWithPassword(email, password) {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    },
    async signUp(email, password) {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      return data;
    },
    async signInWithGoogle(redirectTo) {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) throw error;
      return data;
    },
    async resetPasswordRequest(email, redirectTo) {
      const sb = requireSupabase();
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
    },
    async updatePassword(newPassword) {
      const sb = requireSupabase();
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) throw error;
    },
    async signOut() {
      const sb = requireSupabase();
      const { error } = await sb.auth.signOut();
      if (error) throw error;
    },
    onAuthStateChange(callback) {
      const sb = requireSupabase();
      return sb.auth.onAuthStateChange(callback);
    },
  },

  books: {
    async list() {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from("books")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(mapBook);
    },
    async get(id) {
      const sb = requireSupabase();
      const { data, error } = await sb.from("books").select("*").eq("id", id).single();
      if (error) throw error;
      return mapBook(data);
    },
    async create(payload) {
      const sb = requireSupabase();
      const user = await getUser();
      const row = { ...payload, user_id: user.id };
      const { data, error } = await sb.from("books").insert(row).select().single();
      if (error) throw error;
      return mapBook(data);
    },
    async update(id, patch) {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from("books")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return mapBook(data);
    },
    async updateManyByCollection(collectionId, patch) {
      const sb = requireSupabase();
      const { error } = await sb
        .from("books")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("collection_id", collectionId);
      if (error) throw error;
    },
    async remove(id) {
      const sb = requireSupabase();
      const { error } = await sb.from("books").delete().eq("id", id);
      if (error) throw error;
    },
  },

  collections: {
    async list() {
      const sb = requireSupabase();
      const { data, error } = await sb.from("collections").select("*").order("name");
      if (error) throw error;
      return data || [];
    },
    async create(payload) {
      const sb = requireSupabase();
      const user = await getUser();
      const { data, error } = await sb
        .from("collections")
        .insert({ ...payload, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async remove(id) {
      const sb = requireSupabase();
      const { error } = await sb.from("collections").delete().eq("id", id);
      if (error) throw error;
    },
  },

  notes: {
    async list(bookId) {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from("notes")
        .select("*")
        .eq("book_id", bookId)
        .order("page", { ascending: true })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async create(payload) {
      const sb = requireSupabase();
      const user = await getUser();
      const { data, error } = await sb
        .from("notes")
        .insert({ ...payload, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async update(id, patch) {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from("notes")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    async remove(id) {
      const sb = requireSupabase();
      const { error } = await sb.from("notes").delete().eq("id", id);
      if (error) throw error;
    },
  },

  storage: {
    async uploadBookFile(file, nameHint = "book") {
      const user = await getUser();
      const safe = (nameHint || "book").replace(/[^a-z0-9._-]+/gi, "-").toLowerCase();
      const path = `${user.id}/${Date.now()}-${safe}`;
      const url = await uploadToBucket("books", path, file, file.type || "application/octet-stream");
      return { path, url };
    },
    async uploadCover(file, nameHint = "cover") {
      const user = await getUser();
      const safe = (nameHint || "cover").replace(/[^a-z0-9._-]+/gi, "-").toLowerCase();
      const path = `${user.id}/${Date.now()}-${safe}`;
      const url = await uploadToBucket("covers", path, file, file.type || "image/png");
      return { path, url };
    },
  },
};
