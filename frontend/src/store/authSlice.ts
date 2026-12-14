import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api, type User } from '@/lib/api';

export interface AuthState {
  user: User | null;
  /** 'loading' até descobrir se há alguém logado (evita "piscar" o botão Entrar). */
  status: 'loading' | 'ready';
  googleClientId: string | null;
}

const initialState: AuthState = { user: null, status: 'loading', googleClientId: null };

/** Na abertura do site: quem está logado (pelo cookie) e se o Google está configurado. */
export const loadSession = createAsyncThunk('auth/loadSession', async () => {
  const [user, config] = await Promise.all([
    api.me().catch(() => null),
    api.authConfig().catch(() => ({ googleClientId: null })),
  ]);
  return { user, googleClientId: config.googleClientId };
});

export const logout = createAsyncThunk('auth/logout', async () => {
  await api.logout().catch(() => undefined);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loggedIn(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.status = 'ready';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.googleClientId = action.payload.googleClientId;
        state.status = 'ready';
      })
      .addCase(loadSession.rejected, (state) => {
        state.status = 'ready';
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      });
  },
});

export const { loggedIn } = authSlice.actions;
export const authReducer = authSlice.reducer;
