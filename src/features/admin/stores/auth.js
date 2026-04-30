// src/stores/auth.js
import { defineStore } from "pinia";
import { supabase } from "@/supabase";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    session: null,
    user: null,
    profile: null,
    isAdmin: false,
    loading: false,
    initialized: false,
    _subscription: null,
    _pendingNullCheckId: null,
  }),
  actions: {
    async init() {
      if (this.initialized) return;

      try {
        const { data } = await supabase.auth.getSession();
        const session = data?.session ?? null;
        this._applySession(session);

        // subscribe to auth changes (Supabase v2 signature: (event, session))
        const listener = supabase.auth.onAuthStateChange(
          async (event, sessionArg) => {
            try {
              // if we have a session object, apply immediately
              if (sessionArg) {
                if (this._pendingNullCheckId) {
                  clearTimeout(this._pendingNullCheckId);
                  this._pendingNullCheckId = null;
                }
                this._applySession(sessionArg);
                return;
              }

              // explicit sign-out -> clear immediately
              if (event === "SIGNED_OUT" || event === "USER_DELETED") {
                this._clearSession();
                return;
              }

              // otherwise, sessionArg is null but event isn't explicit sign-out.
              // debounce and confirm with getSession() to avoid transient nulls.
              if (this._pendingNullCheckId)
                clearTimeout(this._pendingNullCheckId);
              this._pendingNullCheckId = setTimeout(async () => {
                try {
                  const { data: confirm } = await supabase.auth.getSession();
                  const confirmed = confirm?.session ?? null;
                  if (confirmed) {
                    this._applySession(confirmed);
                  } else {
                    this._clearSession();
                  }
                } catch (e) {
                  this._clearSession();
                } finally {
                  this._pendingNullCheckId = null;
                }
              }, 250); // short debounce
            } catch (e) {
              console.error("[auth] onAuthStateChange handler error", e);
            }
          },
        );

        // store subscription (SDK may return listener or { subscription } shape)
        this._subscription = listener?.subscription ?? listener;

        // expose for debugging
        if (typeof window !== "undefined") {
          window.__auth = this;
          console.debug("[auth] exposed store on window.__auth");
        }

        // If a session/user exists, ensure we wait for their profile to load
        if (this.user) {
          try {
            await this.fetchProfile();
          } catch (e) {
            console.warn(
              "[auth] fetchProfile during init failed (non-fatal)",
              e,
            );
          }
        }

        console.debug(
          "[auth] init complete — userId:",
          this.user?.id,
          "isAdmin:",
          this.isAdmin,
        );
      } catch (err) {
        console.error("[auth] init error", err);
      } finally {
        // mark initialization finished only after the above work (prevents race)
        this.initialized = true;
      }
    },

    _applySession(session) {
      this.session = session ?? null;
      this.user = session?.user ?? null;
      // do not block here; fetchProfile is awaited by init() if needed.
      if (this.user) {
        this.fetchProfile().catch((e) => {
          console.warn("[auth] fetchProfile during applySession failed", e);
        });
      } else {
        this.profile = null;
        this.isAdmin = false;
      }
    },

    _clearSession() {
      this.session = null;
      this.user = null;
      this.profile = null;
      this.isAdmin = false;
    },

    async fetchProfile() {
      if (!this.user) {
        this.profile = null;
        this.isAdmin = false;
        return;
      }
      this.loading = true;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("is_admin, full_name")
          .eq("id", this.user.id)
          .maybeSingle();

        if (error) {
          console.error("[auth] fetchProfile error", error);
          // keep existing profile/isAdmin rather than flipping UI to logged-out
          return;
        }
        this.profile = data ?? null;
        this.isAdmin = !!data?.is_admin;
      } catch (err) {
      } finally {
        this.loading = false;
      }
    },

    async signIn(email, password) {
      this.loading = true;
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        const session = data?.session ?? null;
        this._applySession(session);
        return data;
      } finally {
        this.loading = false;
      }
    },

    async signOut() {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error("[auth] signOut error", err);
      } finally {
        this._clearSession();
      }
    },

    unsubscribe() {
      try {
        if (this._pendingNullCheckId) {
          clearTimeout(this._pendingNullCheckId);
          this._pendingNullCheckId = null;
        }
        if (!this._subscription) return;
        if (typeof this._subscription.unsubscribe === "function") {
          this._subscription.unsubscribe();
        } else if (typeof this._subscription.remove === "function") {
          this._subscription.remove();
        }
        this._subscription = null;
      } catch (e) {
        console.error("[auth] unsubscribe error", e);
      }
    },
  },
});
